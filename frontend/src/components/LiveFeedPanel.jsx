import { useEffect, useRef, useState } from "react";

const FIRST_FRAME_DELAY_MS = 250;
const LIVE_DETECTION_INTERVAL_MS = 1500;
const JPEG_QUALITY = 0.82;

function getErrorMessage(error) {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  return "Unable to access the live feed right now.";
}

function LiveFeedPanel({ isActive, onDetectFrame }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const loopTimeoutRef = useRef(null);
  const isDetectingRef = useRef(false);

  const [cameraError, setCameraError] = useState("");
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isStartingCamera, setIsStartingCamera] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);

  const stopLoop = ({ resetState = true } = {}) => {
    if (loopTimeoutRef.current) {
      window.clearTimeout(loopTimeoutRef.current);
      loopTimeoutRef.current = null;
    }

    isDetectingRef.current = false;
    if (resetState) {
      setIsDetecting(false);
    }
  };

  const stopCamera = ({ resetState = true } = {}) => {
    stopLoop({ resetState });

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }

    if (resetState) {
      setIsStartingCamera(false);
      setIsCameraReady(false);
    }
  };

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("This browser does not support live camera capture.");
      return false;
    }

    setIsStartingCamera(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setCameraError("");
      setIsCameraReady(true);
      return true;
    } catch (error) {
      setCameraError(getErrorMessage(error) || "Camera permission was denied.");
      stopCamera();
      return false;
    } finally {
      setIsStartingCamera(false);
    }
  };

  const captureAndDetect = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (!video || !canvas || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      throw new Error("Camera is still warming up. Try starting the live feed again.");
    }

    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Unable to capture frames from the camera preview.");
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise((resolve) => {
      canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY);
    });

    if (!blob) {
      throw new Error("Unable to serialize the current live frame.");
    }

    await onDetectFrame(blob, {
      sourceLabel: "Live camera",
      fileName: `live-frame-${Date.now()}.jpg`,
      clearOnError: false,
    });
  };

  const scheduleNextFrame = (delayMs = LIVE_DETECTION_INTERVAL_MS) => {
    if (!isDetectingRef.current) {
      return;
    }

    loopTimeoutRef.current = window.setTimeout(async () => {
      if (!isDetectingRef.current) {
        return;
      }

      try {
        await captureAndDetect();
      } catch (error) {
        setCameraError(getErrorMessage(error));
        stopLoop();
        return;
      }

      scheduleNextFrame();
    }, delayMs);
  };

  const handleToggleLiveFeed = async () => {
    if (isDetectingRef.current) {
      stopLoop();
      return;
    }

    const cameraReady = streamRef.current ? true : await startCamera();
    if (!cameraReady) {
      return;
    }

    setCameraError("");
    setIsDetecting(true);
    isDetectingRef.current = true;
    scheduleNextFrame(FIRST_FRAME_DELAY_MS);
  };

  const handleStopCamera = () => {
    stopCamera();
  };

  useEffect(() => {
    if (!isActive) {
      stopCamera();
    }
  }, [isActive]);

  useEffect(() => {
    return () => {
      stopCamera({ resetState: false });
    };
  }, []);

  return (
    <div className="live-feed-panel">
      <p className="section-kicker">Live camera</p>
      <h2>Run rolling detections</h2>
      <p className="uploader-copy">
        Use your webcam as a live source. The dashboard captures one frame at a time and sends it
        to the same FastAPI detection route every 1.5 seconds.
      </p>

      <div className="live-video-shell">
        <video
          ref={videoRef}
          className={`live-video ${isCameraReady ? "" : "live-video-hidden"}`}
          autoPlay
          muted
          playsInline
        />
        {!isCameraReady ? (
          <div className="live-video-placeholder">
            <p>Enable your camera to start live detection.</p>
          </div>
        ) : null}
      </div>

      <div className="live-feed-meta">
        <span className={`status-pill ${isDetecting ? "status-pill-live" : ""}`}>
          {isStartingCamera
            ? "Connecting camera"
            : isDetecting
              ? "Live detection active"
              : isCameraReady
                ? "Camera ready"
                : "Camera offline"}
        </span>
        <span className="uploader-hint">Frames are processed sequentially to avoid overlap.</span>
      </div>

      <div className="uploader-actions">
        <button
          className="primary-button"
          type="button"
          onClick={handleToggleLiveFeed}
          disabled={isStartingCamera}
        >
          {isStartingCamera
            ? "Connecting camera..."
            : isDetecting
              ? "Pause live feed"
              : "Start live feed"}
        </button>

        {isCameraReady ? (
          <button className="ghost-button" type="button" onClick={handleStopCamera} disabled={isStartingCamera}>
            Stop camera
          </button>
        ) : null}
      </div>

      {cameraError ? <p className="inline-note inline-note-error">{cameraError}</p> : null}

      <canvas ref={canvasRef} className="visually-hidden" />
    </div>
  );
}

export default LiveFeedPanel;
