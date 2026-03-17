function formatBoundingBox(bbox) {
  return bbox.map((value) => value.toFixed(2)).join(", ");
}

function DetectionTable({ detections }) {
  if (!detections.length) {
    return (
      <div className="empty-state empty-state-compact">
        <p>No detections yet. Upload an image to populate the table.</p>
      </div>
    );
  }

  return (
    <div className="table-shell">
      <table className="detection-table">
        <thead>
          <tr>
            <th>Label</th>
            <th>Confidence</th>
            <th>Bounding box</th>
          </tr>
        </thead>
        <tbody>
          {detections.map((detection, index) => (
            <tr key={`${detection.label}-${index}`}>
              <td>
                <span className="label-pill">{detection.label}</span>
              </td>
              <td>{(detection.confidence * 100).toFixed(1)}%</td>
              <td>{formatBoundingBox(detection.bbox)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default DetectionTable;

