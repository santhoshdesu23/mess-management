import { BrowserCodeReader, BrowserQRCodeReader } from '@zxing/browser';
import type { IScannerControls } from '@zxing/browser';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Info,
  PauseCircle,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SwitchCamera,
  UserCheck,
  UserX,
  Video,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AdminAttendanceEntry,
  AdminPaymentEntry,
  BillingPeriod,
  ManagedStudent,
  MealSlotType,
  MessPlan,
} from '../../types';
import {
  isStudentEligibleForMealToday,
  type MealEligibilityFailureCode,
} from '../../lib/billingUtils';
import {
  DEMO_TODAY_ISO,
  formatFullDate,
  formatShortDate,
  getActualTodayIso,
} from '../../lib/dateUtils';
import { parseStudentQrPayload } from '../../lib/qrPayload';
import { Avatar } from '../../components/ui/Avatar';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { FieldWrapper } from '../../components/ui/FormField';
import { Modal } from '../../components/ui/Modal';
import { StatusBadge } from '../../components/ui/StatusBadge';

type CameraState =
  | 'not-started'
  | 'requesting-permission'
  | 'active'
  | 'permission-denied'
  | 'no-camera'
  | 'camera-in-use'
  | 'unsupported';

type ScanResultState =
  | 'idle'
  | 'qr-detected'
  | 'recorded-success'
  | 'audited-override'
  | 'invalid-qr'
  | 'student-not-found'
  | 'account-inactive'
  | 'mess-paused'
  | 'plan-expired'
  | 'before-service-start'
  | 'no-plan'
  | 'meal-excluded'
  | 'duplicate';

interface ScanFeedback {
  state: ScanResultState;
  title: string;
  message: string;
  student?: ManagedStudent;
  planName?: string;
  meal: MealSlotType;
  scanTime?: string;
  existingTime?: string;
  attemptMode?: 'qr' | 'manual';
  failureCode?: MealEligibilityFailureCode;
}

interface AdminScannerPageProps {
  students: ManagedStudent[];
  plans: MessPlan[];
  attendanceEntries: AdminAttendanceEntry[];
  billingPeriods?: BillingPeriod[];
  payments?: AdminPaymentEntry[];
  onRecordMealAttendance: (
    studentId: string,
    meal: MealSlotType,
    timeLabel: string
  ) => { status: 'recorded' | 'duplicate'; existingTime?: string };
  onAuditedManualOverrideAttendance?: (
    studentId: string,
    meal: MealSlotType,
    timeLabel: string,
    reason: string
  ) => { status: 'recorded' | 'duplicate'; existingTime?: string };
}

const MEAL_SESSIONS: MealSlotType[] = ['Breakfast', 'Lunch', 'Dinner'];

export function AdminScannerPage({
  students,
  plans,
  attendanceEntries,
  billingPeriods = [],
  payments = [],
  onRecordMealAttendance,
  onAuditedManualOverrideAttendance,
}: AdminScannerPageProps) {
  const [selectedMeal, setSelectedMeal] = useState<MealSlotType>('Dinner');
  const [cameraState, setCameraState] = useState<CameraState>('not-started');
  const [cameraError, setCameraError] = useState<string>('');
  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);

  const [scanFeedback, setScanFeedback] = useState<ScanFeedback | null>(null);
  const [manualQuery, setManualQuery] = useState('');
  const [overrideTarget, setOverrideTarget] = useState<{
    student: ManagedStudent;
    meal: MealSlotType;
    blockedReason: string;
  } | null>(null);
  const [overrideReason, setOverrideReason] = useState('');
  const [overrideError, setOverrideError] = useState('');

  // Refs for camera stream, ZXing controls, and avoiding stale closures during continuous scanning
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const isStartingRef = useRef(false);
  const mountedRef = useRef(true);
  const isProcessingScanRef = useRef(false);
  const lastProcessedRef = useRef<{ key: string; at: number } | null>(null);

  const selectedMealRef = useRef(selectedMeal);
  useEffect(() => {
    selectedMealRef.current = selectedMeal;
  }, [selectedMeal]);

  const stopCameraResources = useCallback(() => {
    try {
      controlsRef.current?.stop();
    } catch {
      // Ignore cleanup errors if controls already stopped
    }
    controlsRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore individual track stop errors
        }
      });
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    try {
      BrowserCodeReader.releaseAllStreams();
    } catch {
      // Ignore global stream cleanup errors
    }
  }, []);

  const handleStopCamera = useCallback(() => {
    stopCameraResources();
    setCameraState('not-started');
    setCameraError('');
  }, [stopCameraResources]);

  // Stop camera automatically if component unmounts or admin navigates away
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopCameraResources();
    };
  }, [stopCameraResources]);

  const formatCurrentScanTime = () =>
    new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });

  const validateAndProcess = useCallback(
    (
      identifierOrPayload: string,
      mode: 'qr' | 'manual'
    ) => {
      const meal = selectedMealRef.current;

      let studentId = identifierOrPayload.trim();
      if (mode === 'qr') {
        const parsed = parseStudentQrPayload(identifierOrPayload);
        if (!parsed.valid || !parsed.studentId) {
          setScanFeedback({
            state: 'invalid-qr',
            title: 'Invalid QR Code',
            message:
              'This QR code is not a valid Majestic Mess student meal pass.',
            meal,
            attemptMode: mode,
          });
          return;
        }
        studentId = parsed.studentId;
      }

      const found = students.find(
        (s) => s.id.toUpperCase() === studentId.toUpperCase()
      );
      if (!found) {
        setScanFeedback({
          state: 'student-not-found',
          title: 'Student Not Found',
          message: `No registered student matched ID "${studentId}".`,
          meal,
          attemptMode: mode,
        });
        return;
      }

      const assignedPlan = found.assignedPlanId
        ? plans.find((p) => p.id === found.assignedPlanId) ?? null
        : null;

      const eligibility = isStudentEligibleForMealToday({
        student: found,
        plan: assignedPlan,
        billingPeriods,
        payments,
        meal,
        todayIso: getActualTodayIso(),
      });

      if (!eligibility.eligible) {
        if (eligibility.code === 'PAUSED') {
          setScanFeedback({
            state: 'mess-paused',
            title: 'Mess Subscription Paused',
            message:
              'Mess subscription is currently paused. Contact the mess admin.',
            student: found,
            planName: assignedPlan?.name ?? found.planName,
            meal,
            attemptMode: mode,
            failureCode: eligibility.code,
          });
          return;
        }
        if (eligibility.code === 'INACTIVE') {
          setScanFeedback({
            state: 'account-inactive',
            title: 'Student Account Inactive',
            message:
              eligibility.reason ??
              `${found.name}'s (${found.id}) account is currently inactive.`,
            student: found,
            meal,
            attemptMode: mode,
            failureCode: eligibility.code,
          });
          return;
        }
        if (
          eligibility.code === 'NO_PLAN' ||
          eligibility.code === 'PLAN_INACTIVE'
        ) {
          setScanFeedback({
            state: 'no-plan',
            title:
              eligibility.code === 'PLAN_INACTIVE'
                ? 'Assigned Plan Inactive'
                : 'No Assigned Mess Plan',
            message:
              eligibility.reason ??
              'This student does not have an active assigned mess plan.',
            student: found,
            planName: assignedPlan?.name,
            meal,
            attemptMode: mode,
            failureCode: eligibility.code,
          });
          return;
        }
        if (eligibility.code === 'EXPIRED') {
          setScanFeedback({
            state: 'plan-expired',
            title: 'Mess Plan Expired',
            message:
              eligibility.reason ??
              `${found.name}'s mess subscription period has expired.`,
            student: found,
            planName: assignedPlan?.name,
            meal,
            attemptMode: mode,
            failureCode: eligibility.code,
          });
          return;
        }
        if (eligibility.code === 'MEAL_EXCLUDED') {
          setScanFeedback({
            state: 'meal-excluded',
            title: 'Meal Not Included in Plan',
            message:
              eligibility.reason ??
              `${meal} is not included in ${found.name}'s assigned plan.`,
            student: found,
            planName: assignedPlan?.name,
            meal,
            attemptMode: mode,
            failureCode: eligibility.code,
          });
          return;
        }
        setScanFeedback({
          state: 'before-service-start',
          title: 'Service Period Not Active',
          message:
            eligibility.reason ??
            `${found.name} is not yet eligible for mess attendance.`,
          student: found,
          planName: assignedPlan?.name,
          meal,
          attemptMode: mode,
          failureCode: eligibility.code,
        });
        return;
      }

      const scanTime = formatCurrentScanTime();
      const outcome = onRecordMealAttendance(found.id, meal, scanTime);

      if (outcome.status === 'duplicate') {
        setScanFeedback({
          state: 'duplicate',
          title: 'Duplicate Meal Attendance',
          message: `${found.name} (${found.id}) already recorded ${meal} attendance today at ${
            outcome.existingTime ?? 'earlier'
          }.`,
          student: found,
          planName: assignedPlan?.name,
          meal,
          existingTime: outcome.existingTime,
          attemptMode: mode,
        });
        return;
      }

      setScanFeedback({
        state: 'recorded-success',
        title: 'Attendance Recorded Successfully',
        message: `${meal} check-in recorded for ${found.name} (${
          assignedPlan?.name ?? found.planName
        }).`,
        student: found,
        planName: assignedPlan?.name,
        meal,
        scanTime,
        attemptMode: mode,
      });
    },
    [students, plans, billingPeriods, payments, onRecordMealAttendance]
  );

  const handleConfirmAuditedOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideTarget || !onAuditedManualOverrideAttendance) return;
    if (!overrideReason.trim()) {
      setOverrideError('Audit reason is required for manual attendance override.');
      return;
    }
    const scanTime = formatCurrentScanTime();
    const outcome = onAuditedManualOverrideAttendance(
      overrideTarget.student.id,
      overrideTarget.meal,
      scanTime,
      overrideReason.trim()
    );
    const planName = getStudentPlanName(overrideTarget.student);
    if (outcome.status === 'duplicate') {
      setScanFeedback({
        state: 'duplicate',
        title: 'Duplicate Meal Attendance',
        message: `${overrideTarget.student.name} (${overrideTarget.student.id}) already recorded ${overrideTarget.meal} today at ${
          outcome.existingTime ?? 'earlier'
        }.`,
        student: overrideTarget.student,
        planName,
        meal: overrideTarget.meal,
        existingTime: outcome.existingTime,
        attemptMode: 'manual',
      });
    } else {
      setScanFeedback({
        state: 'audited-override',
        title: 'Audited Manual Override Recorded',
        message: `${overrideTarget.meal} check-in recorded via Admin Audited Override ("${overrideReason.trim()}").`,
        student: overrideTarget.student,
        planName,
        meal: overrideTarget.meal,
        scanTime,
        attemptMode: 'manual',
      });
    }
    setOverrideTarget(null);
    setOverrideReason('');
    setOverrideError('');
  };

  const validateAndProcessRef = useRef(validateAndProcess);
  useEffect(() => {
    validateAndProcessRef.current = validateAndProcess;
  }, [validateAndProcess]);

  const handleDecodedQr = useCallback((rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isProcessingScanRef.current) return;

    const meal = selectedMealRef.current;
    const guardKey = `${meal}:${trimmed}`;
    const now = Date.now();

    // Prevent the exact same QR frame from firing repeatedly while held in front of lens
    if (
      lastProcessedRef.current &&
      lastProcessedRef.current.key === guardKey &&
      now - lastProcessedRef.current.at < 3500
    ) {
      return;
    }

    isProcessingScanRef.current = true;
    lastProcessedRef.current = { key: guardKey, at: now };

    setScanFeedback({
      state: 'qr-detected',
      title: 'QR Detected',
      message: 'Validating student pass and assigned meal plan…',
      meal,
    });

    validateAndProcessRef.current(trimmed, 'qr');

    window.setTimeout(() => {
      isProcessingScanRef.current = false;
    }, 800);
  }, []);

  const startCamera = useCallback(
    async (requestedDeviceId?: string) => {
      if (isStartingRef.current) return;

      if (
        typeof window === 'undefined' ||
        !window.isSecureContext ||
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        typeof navigator.mediaDevices.getUserMedia !== 'function'
      ) {
        setCameraState('unsupported');
        setCameraError(
          'Camera access requires a secure HTTPS connection (or localhost during development) in a modern browser.'
        );
        return;
      }

      isStartingRef.current = true;
      stopCameraResources();
      setCameraError('');
      setCameraState('requesting-permission');

      try {
        let stream: MediaStream;
        const primaryConstraints: MediaStreamConstraints = requestedDeviceId
          ? {
              video: {
                deviceId: { exact: requestedDeviceId },
                width: { ideal: 1280 },
                height: { ideal: 720 },
              },
              audio: false,
            }
          : {
              video: {
                facingMode: { ideal: 'environment' },
                width: { ideal: 1280 },
                height: { ideal: 720 },
              },
              audio: false,
            };

        try {
          stream = await navigator.mediaDevices.getUserMedia(primaryConstraints);
        } catch (constraintErr) {
          const name =
            constraintErr instanceof Error ? constraintErr.name : '';
          if (name === 'OverconstrainedError' || name === 'ConstraintNotSatisfiedError') {
            stream = await navigator.mediaDevices.getUserMedia({
              video: true,
              audio: false,
            });
          } else {
            throw constraintErr;
          }
        }

        if (!mountedRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;

        // Refresh enumerated cameras now that permission is granted
        try {
          const allDevices = await navigator.mediaDevices.enumerateDevices();
          const videoDevices = allDevices.filter((d) => d.kind === 'videoinput');
          setAvailableCameras(videoDevices);
          const currentTrackDeviceId =
            stream.getVideoTracks()[0]?.getSettings().deviceId ?? null;
          setActiveDeviceId(currentTrackDeviceId ?? requestedDeviceId ?? null);
        } catch {
          // Device enumeration failure is non-fatal
        }

        const videoEl = videoRef.current;
        if (!videoEl) {
          throw new Error('Video preview element is unavailable.');
        }

        const reader = new BrowserQRCodeReader(undefined, {
          delayBetweenScanAttempts: 250,
          delayBetweenScanSuccess: 900,
          tryPlayVideoTimeout: 10000,
        });

        const controls = await reader.decodeFromStream(
          stream,
          videoEl,
          (result, error) => {
            if (!mountedRef.current) return;
            if (result) {
              handleDecodedQr(result.getText());
            } else if (
              error &&
              error.name !== 'NotFoundException' &&
              error.name !== 'ChecksumException' &&
              error.name !== 'FormatException'
            ) {
              // Ignore single-frame decoding misses
            }
          }
        );

        if (!mountedRef.current) {
          controls.stop();
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        controlsRef.current = controls;
        setCameraState('active');
      } catch (err) {
        stopCameraResources();
        if (!mountedRef.current) return;

        const errName = err instanceof Error ? err.name : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          setCameraState('permission-denied');
          setCameraError(
            'Camera permission was denied. Allow camera access in your browser settings or address bar, then click Retry.'
          );
        } else if (
          errName === 'NotFoundError' ||
          errName === 'DevicesNotFoundError'
        ) {
          setCameraState('no-camera');
          setCameraError(
            'No camera device was detected on this device. Connect a camera or use Manual Student Lookup.'
          );
        } else if (
          errName === 'NotReadableError' ||
          errName === 'TrackStartError' ||
          errName === 'AbortError'
        ) {
          setCameraState('camera-in-use');
          setCameraError(
            'Camera is currently unavailable or in use by another application. Close other camera apps and try again.'
          );
        } else if (errName === 'SecurityError') {
          setCameraState('unsupported');
          setCameraError(
            'Camera access requires a secure HTTPS connection (or localhost during development).'
          );
        } else {
          setCameraState('camera-in-use');
          setCameraError(
            err instanceof Error
              ? err.message
              : 'Unable to start the device camera.'
          );
        }
      } finally {
        isStartingRef.current = false;
      }
    },
    [handleDecodedQr, stopCameraResources]
  );

  const handleSwitchCamera = () => {
    if (availableCameras.length < 2) return;
    const currentIndex = availableCameras.findIndex(
      (d) => d.deviceId === activeDeviceId
    );
    const nextIndex =
      currentIndex >= 0 ? (currentIndex + 1) % availableCameras.length : 0;
    const nextDevice = availableCameras[nextIndex];
    if (nextDevice) {
      void startCamera(nextDevice.deviceId);
    }
  };

  const todayScans = useMemo(() => {
    const rows: Array<{
      student: ManagedStudent;
      meal: MealSlotType;
      time: string;
    }> = [];
    attendanceEntries
      .filter((e) => e.date === DEMO_TODAY_ISO)
      .forEach((entry) => {
        const st = students.find((s) => s.id === entry.studentId);
        if (!st) return;
        if (entry.dinnerAt)
          rows.push({ student: st, meal: 'Dinner', time: entry.dinnerAt });
        if (entry.lunchAt)
          rows.push({ student: st, meal: 'Lunch', time: entry.lunchAt });
        if (entry.breakfastAt)
          rows.push({ student: st, meal: 'Breakfast', time: entry.breakfastAt });
      });
    return rows.slice(0, 8);
  }, [attendanceEntries, students]);

  const manualResults = useMemo(() => {
    const q = manualQuery.trim().toLowerCase();
    if (!q) {
      return students.filter((s) => s.accountStatus === 'Active').slice(0, 6);
    }
    return students.filter((s) => {
      const hay = `${s.name} ${s.id} ${s.hostel}`.toLowerCase();
      return hay.includes(q);
    });
  }, [manualQuery, students]);

  const getStudentPlanName = (st: ManagedStudent) => {
    if (!st.assignedPlanId) return 'Plan not assigned';
    return plans.find((p) => p.id === st.assignedPlanId)?.name ?? st.planName;
  };

  const cameraStatusBadge = () => {
    switch (cameraState) {
      case 'active':
        return <StatusBadge variant="success" dot>Camera Active & Scanning</StatusBadge>;
      case 'requesting-permission':
        return <StatusBadge variant="warning" dot>Requesting Permission</StatusBadge>;
      case 'permission-denied':
      case 'no-camera':
      case 'camera-in-use':
      case 'unsupported':
        return <StatusBadge variant="error" dot>Camera Unavailable</StatusBadge>;
      default:
        return <StatusBadge variant="neutral" dot>Camera Not Started</StatusBadge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Page Heading & Meal Session Selector */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-[#202923]">
            Meal Attendance Scanner
          </h2>
          <p className="mt-1 text-sm text-[#6B756E]">
            {formatFullDate(DEMO_TODAY_ISO)} · Select meal session and scan student meal QR pass
          </p>
        </div>

        <div
          className="inline-flex rounded-xl border border-[#E8EBE5] bg-white p-1"
          role="tablist"
          aria-label="Meal session selector"
        >
          {MEAL_SESSIONS.map((meal) => {
            const active = selectedMeal === meal;
            return (
              <button
                key={meal}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedMeal(meal);
                  // Clear stale session result so admin gets fresh feedback for the new meal
                  setScanFeedback(null);
                  lastProcessedRef.current = null;
                }}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#173F35] text-white'
                    : 'text-[#5E6761] hover:text-[#202923]'
                }`}
              >
                {meal}
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Real Device Camera Scanner & Live Feedback */}
        <div className="lg:col-span-7 space-y-5">
          <Card padding="md" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <QrCode size={18} className="text-[#173F35]" aria-hidden="true" />
                <h3 className="text-base font-semibold text-[#202923]">
                  {selectedMeal} Live Camera Scanner
                </h3>
              </div>
              {cameraStatusBadge()}
            </div>

            {/* Camera Controls */}
            <div className="flex flex-wrap items-center gap-2">
              {cameraState !== 'active' && cameraState !== 'requesting-permission' ? (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Camera size={15} />}
                  onClick={() => void startCamera()}
                >
                  Start Camera
                </Button>
              ) : (
                <Button
                  variant="danger"
                  size="sm"
                  leftIcon={<CameraOff size={15} />}
                  onClick={handleStopCamera}
                >
                  Stop Camera
                </Button>
              )}

              {cameraState === 'active' && availableCameras.length > 1 && (
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<SwitchCamera size={15} />}
                  onClick={handleSwitchCamera}
                >
                  Switch Camera ({availableCameras.length})
                </Button>
              )}

              {(cameraState === 'permission-denied' ||
                cameraState === 'camera-in-use' ||
                cameraState === 'no-camera') && (
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<RefreshCw size={14} />}
                  onClick={() => void startCamera()}
                >
                  Retry Camera
                </Button>
              )}
            </div>

            {/* Real Video Stream Viewport */}
            <div className="relative aspect-[4/3] sm:aspect-video w-full overflow-hidden rounded-2xl border border-[#DCE5D8] bg-[#12352D] flex items-center justify-center">
              {/* Live Video Element (kept mounted with opacity toggle for reliable iOS/Android playback) */}
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
                  cameraState === 'active' ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
              />

              {/* Active Scanning Viewfinder Reticle Overlay */}
              {cameraState === 'active' && (
                <div className="pointer-events-none relative z-10 flex flex-col items-center justify-center">
                  <div className="h-44 w-44 sm:h-52 sm:w-52 rounded-2xl border-2 border-white/80 shadow-[0_0_0_9999px_rgba(18,53,45,0.42)] relative">
                    <span className="absolute -top-1 -left-1 h-5 w-5 rounded-tl-lg border-t-4 border-l-4 border-[#A8B9A0]" />
                    <span className="absolute -top-1 -right-1 h-5 w-5 rounded-tr-lg border-t-4 border-r-4 border-[#A8B9A0]" />
                    <span className="absolute -bottom-1 -left-1 h-5 w-5 rounded-bl-lg border-b-4 border-l-4 border-[#A8B9A0]" />
                    <span className="absolute -bottom-1 -right-1 h-5 w-5 rounded-br-lg border-b-4 border-r-4 border-[#A8B9A0]" />
                  </div>
                  <p className="mt-4 rounded-full bg-black/55 px-3 py-1 text-xs font-medium text-white backdrop-blur-xs">
                    Align student QR code inside frame for {selectedMeal}
                  </p>
                </div>
              )}

              {/* Non-Active Camera Placeholder / Error Overlay */}
              {cameraState !== 'active' && (
                <div className="relative z-10 max-w-sm px-5 py-6 text-center text-white space-y-3">
                  {cameraState === 'requesting-permission' ? (
                    <>
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 text-[#A8B9A0]">
                        <Video size={24} className="animate-pulse" aria-hidden="true" />
                      </div>
                      <p className="text-sm font-semibold">
                        Requesting Camera Permission…
                      </p>
                      <p className="text-xs text-[#C9D6C3]">
                        Please allow camera access in your browser prompt to start QR scanning.
                      </p>
                    </>
                  ) : cameraState === 'not-started' ? (
                    <>
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white/12 text-[#A8B9A0]">
                        <Camera size={24} aria-hidden="true" />
                      </div>
                      <p className="text-sm font-semibold">
                        Camera Not Started
                      </p>
                      <p className="text-xs leading-relaxed text-[#C9D6C3]">
                        Click <span className="font-semibold text-white">Start Camera</span> above to open your device camera and scan student QR codes for {selectedMeal}.
                      </p>
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Camera size={14} />}
                        onClick={() => void startCamera()}
                      >
                        Start Camera
                      </Button>
                    </>
                  ) : (
                    <>
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FCEEEE]/15 text-[#F6B8B8]">
                        <CameraOff size={24} aria-hidden="true" />
                      </div>
                      <p className="text-sm font-semibold">
                        {cameraState === 'permission-denied' &&
                          'Camera Permission Denied'}
                        {cameraState === 'no-camera' &&
                          'No Camera Device Found'}
                        {cameraState === 'camera-in-use' &&
                          'Camera Unavailable / In Use'}
                        {cameraState === 'unsupported' &&
                          'Secure Context / Browser Required'}
                      </p>
                      <p className="text-xs leading-relaxed text-[#DCE5D8]">
                        {cameraError}
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-[#E8EBE5] bg-[#FAFBF7] px-3 py-2.5 text-xs text-[#5E6761]">
              <Info size={14} className="mt-0.5 shrink-0 text-[#173F35]" aria-hidden="true" />
              <span>
                Real browser QR decoding via <code className="font-mono text-[#173F35]">@zxing/browser</code>. Recorded attendance updates frontend session demo state only.
              </span>
            </div>
          </Card>

          {/* Latest Scan Validation Outcome Card */}
          {scanFeedback && (
            <Card
              padding="md"
              className={
                scanFeedback.state === 'recorded-success' ||
                scanFeedback.state === 'audited-override'
                  ? 'border-[#C6E3D0] bg-[#EAF5EE]/50'
                  : scanFeedback.state === 'duplicate' ||
                      scanFeedback.state === 'meal-excluded' ||
                      scanFeedback.state === 'no-plan' ||
                      scanFeedback.state === 'mess-paused' ||
                      scanFeedback.state === 'before-service-start'
                    ? 'border-[#F0D7A7] bg-[#FDF4E3]/60'
                    : scanFeedback.state === 'qr-detected'
                      ? 'border-[#DCE5D8] bg-[#EEF3EB]/50'
                      : 'border-[#EFC8C8] bg-[#FCEEEE]/55'
              }
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {scanFeedback.state === 'recorded-success' ||
                  scanFeedback.state === 'audited-override' ? (
                    <CheckCircle2 size={20} className="text-[#1D6B44] shrink-0" />
                  ) : scanFeedback.state === 'mess-paused' ? (
                    <PauseCircle size={20} className="text-[#9A5B13] shrink-0" />
                  ) : scanFeedback.state === 'duplicate' ||
                    scanFeedback.state === 'meal-excluded' ||
                    scanFeedback.state === 'no-plan' ||
                    scanFeedback.state === 'before-service-start' ? (
                    <AlertTriangle size={20} className="text-[#9A5B13] shrink-0" />
                  ) : scanFeedback.state === 'student-not-found' ? (
                    <UserX size={20} className="text-[#A63A3A] shrink-0" />
                  ) : (
                    <ShieldAlert size={20} className="text-[#A63A3A] shrink-0" />
                  )}
                  <h4 className="text-sm font-bold text-[#202923]">
                    {scanFeedback.title}
                  </h4>
                </div>
                <StatusBadge
                  variant={
                    scanFeedback.state === 'recorded-success' ||
                    scanFeedback.state === 'audited-override'
                      ? 'success'
                      : scanFeedback.state === 'duplicate' ||
                          scanFeedback.state === 'meal-excluded' ||
                          scanFeedback.state === 'no-plan' ||
                          scanFeedback.state === 'mess-paused' ||
                          scanFeedback.state === 'before-service-start'
                        ? 'warning'
                        : 'error'
                  }
                >
                  {scanFeedback.meal}
                </StatusBadge>
              </div>

              <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#414B44]">
                {scanFeedback.message}
              </p>

              {scanFeedback.state === 'mess-paused' &&
                scanFeedback.student?.pauseEffectiveDate && (
                  <p className="mt-1.5 text-xs font-medium text-[#9A5B13]">
                    Paused since{' '}
                    {formatShortDate(scanFeedback.student.pauseEffectiveDate)} ·{' '}
                    {scanFeedback.student.frozenRemainingDays ?? 0} billing days
                    frozen
                  </p>
                )}

              {scanFeedback.student && (
                <div className="mt-3 flex items-center gap-3.5 rounded-xl border border-[#E8EBE5] bg-white p-3.5">
                  <Avatar
                    name={scanFeedback.student.name}
                    src={scanFeedback.student.avatarUrl}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[#202923]">
                      {scanFeedback.student.name}
                    </p>
                    <p className="text-xs font-medium text-[#173F35]">
                      {scanFeedback.student.id} · {scanFeedback.student.hostel}
                    </p>
                    <p className="mt-0.5 text-xs text-[#6B756E]">
                      Plan:{' '}
                      {scanFeedback.planName ??
                        getStudentPlanName(scanFeedback.student)}
                    </p>
                  </div>
                  {scanFeedback.scanTime && (
                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D6B44]">
                        <Clock size={12} />
                        {scanFeedback.scanTime}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {scanFeedback.attemptMode === 'manual' &&
                scanFeedback.student &&
                onAuditedManualOverrideAttendance &&
                (scanFeedback.state === 'mess-paused' ||
                  scanFeedback.state === 'plan-expired' ||
                  scanFeedback.state === 'before-service-start') && (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-[#DCE1D7] bg-white px-3 py-2">
                    <span className="text-[11px] text-[#5E6761]">
                      Special exception? Record via audited manual override:
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<ShieldCheck size={13} />}
                      onClick={() => {
                        if (!scanFeedback.student) return;
                        setOverrideTarget({
                          student: scanFeedback.student,
                          meal: scanFeedback.meal,
                          blockedReason: scanFeedback.message,
                        });
                        setOverrideReason('');
                        setOverrideError('');
                      }}
                    >
                      Audited Override
                    </Button>
                  </div>
                )}
            </Card>
          )}
        </div>

        {/* Right: Manual Student Lookup + Recent Successful Scans */}
        <div className="lg:col-span-5 space-y-6">
          <Card padding="md" className="space-y-4">
            <div>
              <h3 className="text-base font-semibold text-[#202923]">
                Manual Student Lookup
              </h3>
              <p className="text-xs text-[#6B756E]">
                Search by name or ID to check plan eligibility and record {selectedMeal}
              </p>
            </div>

            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#777F79]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={manualQuery}
                onChange={(e) => setManualQuery(e.target.value)}
                placeholder="Search Alex, Priya, MM2026001..."
                aria-label="Manual student lookup"
                className="h-10 w-full rounded-xl border border-[#DCE1D7] bg-white pl-9 pr-3 text-xs sm:text-sm text-[#202923] focus:border-[#173F35] focus:outline-none"
              />
            </div>

            <div className="divide-y divide-[#E8EBE5] max-h-72 overflow-y-auto">
              {manualResults.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#6B756E]">
                  No students matched "{manualQuery}".
                </p>
              ) : (
                manualResults.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between gap-2 py-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar name={st.name} src={st.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-xs font-semibold text-[#202923]">
                            {st.name}
                          </p>
                          {st.isMessPaused && (
                            <StatusBadge variant="warning">Paused</StatusBadge>
                          )}
                        </div>
                        <p className="truncate text-[11px] text-[#6B756E]">
                          {st.id} · {getStudentPlanName(st)}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      leftIcon={<UserCheck size={13} />}
                      onClick={() => validateAndProcess(st.id, 'manual')}
                    >
                      Record
                    </Button>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card padding="md" className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#202923]">
                Recent Successful Scans
              </h3>
              <span className="text-xs text-[#6B756E]">Dec 13, 2026</span>
            </div>

            <div className="divide-y divide-[#E8EBE5]">
              {todayScans.map((row, idx) => (
                <div
                  key={`${row.student.id}-${row.meal}-${idx}`}
                  className="flex items-center justify-between gap-2 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar
                      name={row.student.name}
                      src={row.student.avatarUrl}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#202923]">
                        {row.student.name}
                      </p>
                      <p className="text-[11px] text-[#6B756E]">
                        {row.student.id} · {row.student.hostel}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <StatusBadge variant="success">{row.meal}</StatusBadge>
                    <p className="mt-0.5 text-[11px] text-[#6B756E]">{row.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* Explicit Audited Manual Override Confirmation */}
      <Modal
        open={Boolean(overrideTarget)}
        onClose={() => {
          setOverrideTarget(null);
          setOverrideReason('');
          setOverrideError('');
        }}
        title="Admin Audited Attendance Override"
        subtitle={
          overrideTarget
            ? `${overrideTarget.student.name} (${overrideTarget.student.id}) · ${overrideTarget.meal}`
            : undefined
        }
        maxWidthClass="sm:max-w-md"
      >
        {overrideTarget && (
          <form onSubmit={handleConfirmAuditedOverride} className="space-y-4">
            <div className="rounded-xl border border-[#F0D7A7] bg-[#FDF4E3] p-3.5 text-xs text-[#7D490D]">
              <p className="font-semibold">Normal check-in blocked:</p>
              <p className="mt-0.5">{overrideTarget.blockedReason}</p>
            </div>

            <FieldWrapper
              id="override-audit-reason"
              label="Mandatory Audit Reason"
              required
              error={overrideError}
              hint="Recorded alongside admin actor ID in attendance logs."
            >
              <textarea
                id="override-audit-reason"
                rows={2}
                required
                value={overrideReason}
                onChange={(e) => {
                  setOverrideReason(e.target.value);
                  setOverrideError('');
                }}
                placeholder="e.g., Warden approved emergency single meal before resume entry"
                className="w-full rounded-xl border border-[#DCE1D7] bg-white px-3.5 py-2.5 text-sm text-[#202923] focus:border-[#173F35] focus:outline-none focus:ring-2 focus:ring-[#173F35]/15"
              />
            </FieldWrapper>

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setOverrideTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                leftIcon={<ShieldCheck size={15} />}
              >
                Confirm Override Check-In
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
