import { useRef, useState } from "react";

function ImageUploader({ onUpload, isLoading }) {
  const inputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const submitFile = (file) => {
    if (!file) {
      return;
    }

    onUpload(file);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const [file] = event.dataTransfer.files;
    submitFile(file);
  };

  const handleChange = (event) => {
    const [file] = event.target.files;
    submitFile(file);
    event.target.value = "";
  };

  return (
    <div
      className={`uploader ${isDragging ? "uploader-dragging" : ""}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      role="presentation"
    >
      <p className="section-kicker">Input image</p>
      <h2>Drag, drop, or browse</h2>
      <p className="uploader-copy">
        Supported formats include JPG, PNG, and WebP. The backend returns both structured
        detections and an annotated image preview.
      </p>

      <div className="uploader-actions">
        <button
          className="primary-button"
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isLoading}
        >
          {isLoading ? "Running detection..." : "Choose image"}
        </button>
        <span className="uploader-hint">or drop a file directly onto this card</span>
      </div>

      <input ref={inputRef} className="visually-hidden" type="file" accept="image/*" onChange={handleChange} />
    </div>
  );
}

export default ImageUploader;

