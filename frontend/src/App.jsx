import { useState } from "react";
import axios from "axios";

import ConfidenceChart from "./components/ConfidenceChart";
import DetectionTable from "./components/DetectionTable";
import ImageUploader from "./components/ImageUploader";
import LiveFeedPanel from "./components/LiveFeedPanel";
import StatsBar from "./components/StatsBar";

const configuredApiUrl =
  import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || "";
const apiBaseUrl = (configuredApiUrl || "/api").replace(/\/$/, "");

function buildChartData(detections) {
  const groupedDetections = detections.reduce((accumulator, detection) => {
    const existing = accumulator[detection.label] || {
      label: detection.label,
      totalConfidence: 0,
      count: 0,
      highestConfidence: 0,
    };

    existing.totalConfidence += detection.confidence;
    existing.count += 1;
    existing.highestConfidence = Math.max(existing.highestConfidence, detection.confidence);
    accumulator[detection.label] = existing;
    return accumulator;
  }, {});

  return Object.values(groupedDetections)
    .map((item) => ({
      label: item.label,
      averageConfidence: Number((item.totalConfidence / item.count).toFixed(3)),
      highestConfidence: Number(item.highestConfidence.toFixed(3)),
      count: item.count,
    }))
    .sort((left, right) => right.averageConfidence - left.averageConfidence);
}

function App() {
  const [detections, setDetections] = useState([]);
  const [annotatedImage, setAnnotatedImage] = useState("");
  const [inferenceMs, setInferenceMs] = useState(0);
  const [imageSize, setImageSize] = useState(null);
  const [fileName, setFileName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [inputMode, setInputMode] = useState("upload");

  const uniqueClasses = [...new Set(detections.map((detection) => detection.label))];
  const chartData = buildChartData(detections);

  const runDetection = async (
    file,
    {
      sourceLabel = file?.name || "Detection input",
      fileName: uploadFileName = file?.name || "capture.jpg",
      clearOnError = true,
    } = {},
  ) => {
    const formData = new FormData();
    formData.append("file", file, uploadFileName);

    setIsLoading(true);
    setError("");

    try {
      const response = await axios.post(`${apiBaseUrl}/detect`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      setDetections(response.data.detections || []);
      setAnnotatedImage(`data:image/jpeg;base64,${response.data.annotated_image}`);
      setInferenceMs(response.data.inference_ms || 0);
      setImageSize(response.data.image_size || null);
      setFileName(sourceLabel);
      return response.data;
    } catch (requestError) {
      const message =
        requestError.response?.data?.detail || "Detection failed. Please try another image.";
      setError(message);
      if (clearOnError) {
        setDetections([]);
        setAnnotatedImage("");
        setInferenceMs(0);
        setImageSize(null);
        setFileName("");
      }
      throw requestError;
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpload = async (file) => {
    await runDetection(file, {
      sourceLabel: file.name,
      fileName: file.name,
      clearOnError: true,
    });
  };

  const handleLiveFrame = async (frameBlob, options) => {
    await runDetection(frameBlob, options);
  };

  return (
    <main className="page-shell">
      <div className="hero-glow hero-glow-left" />
      <div className="hero-glow hero-glow-right" />

      <section className="hero">
        <p className="eyebrow">Real-time computer vision</p>
        <h1>COCO object detection dashboard</h1>
        <p className="hero-copy">
          Switch between static image uploads and a live camera feed, run YOLOv8 inference through
          FastAPI, and inspect every detected object with confidence metrics and bounding box
          details.
        </p>
      </section>

      <section className="dashboard-grid">
        <div className="panel panel-accent">
          <div className="input-mode-switch" role="tablist" aria-label="Detection input mode">
            <button
              className={`mode-tab ${inputMode === "upload" ? "mode-tab-active" : ""}`}
              type="button"
              onClick={() => setInputMode("upload")}
              aria-pressed={inputMode === "upload"}
            >
              Image upload
            </button>
            <button
              className={`mode-tab ${inputMode === "live" ? "mode-tab-active" : ""}`}
              type="button"
              onClick={() => setInputMode("live")}
              aria-pressed={inputMode === "live"}
            >
              Live camera
            </button>
          </div>

          {inputMode === "upload" ? (
            <ImageUploader onUpload={handleUpload} isLoading={isLoading} />
          ) : (
            <LiveFeedPanel isActive={inputMode === "live"} onDetectFrame={handleLiveFrame} />
          )}
          {error ? <p className="error-banner">{error}</p> : null}
        </div>

        <div className="panel panel-preview">
          <div className="panel-heading">
            <div>
              <p className="section-kicker">Annotated output</p>
              <h2>Detection preview</h2>
            </div>
            {fileName ? <span className="file-pill">{fileName}</span> : null}
          </div>

          {annotatedImage ? (
            <figure className="image-frame">
              <img src={annotatedImage} alt="Annotated detection result" />
              {imageSize ? (
                <figcaption>
                  {imageSize.width} x {imageSize.height} px
                </figcaption>
              ) : null}
            </figure>
          ) : (
            <div className="empty-state">
              <p>Upload an image or start live camera detection to see bounding boxes here.</p>
            </div>
          )}
        </div>
      </section>

      <StatsBar
        totalObjects={detections.length}
        uniqueClasses={uniqueClasses.length}
        inferenceMs={inferenceMs}
      />

      <section className="insights-grid">
        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="section-kicker">Confidence</p>
              <h2>Class performance</h2>
            </div>
          </div>
          <ConfidenceChart data={chartData} />
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <p className="section-kicker">Detection log</p>
              <h2>Objects found</h2>
            </div>
          </div>
          <DetectionTable detections={detections} />
        </div>
      </section>
    </main>
  );
}

export default App;
