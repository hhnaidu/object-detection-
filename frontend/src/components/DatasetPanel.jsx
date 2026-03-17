function formatTimestamp(timestamp) {
  if (!timestamp) {
    return "Just now";
  }

  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) {
    return "Just now";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function DatasetPanel({ dataset, onRefresh }) {
  const { available, configured, isLoading, message, runs } = dataset;

  return (
    <section className="panel dataset-panel">
      <div className="panel-heading dataset-heading">
        <div>
          <p className="section-kicker">Dataset</p>
          <h2>Recent saved detections</h2>
          <p className="dataset-copy">
            Image uploads are saved automatically when Supabase is configured. Live camera frames
            stay ephemeral by default so the dataset does not fill up unintentionally.
          </p>
        </div>

        <div className="dataset-actions">
          <span className={`status-pill ${available ? "status-pill-live" : ""}`}>
            {available ? "Dataset connected" : configured ? "Setup incomplete" : "Dataset offline"}
          </span>
          <button className="ghost-button" type="button" onClick={onRefresh} disabled={isLoading}>
            {isLoading ? "Refreshing..." : "Refresh dataset"}
          </button>
        </div>
      </div>

      {message ? <p className="inline-note">{message}</p> : null}

      {!runs.length ? (
        <div className="empty-state empty-state-compact">
          <p>
            {available
              ? "No saved detections yet. Upload an image to start building your dataset."
              : "The dataset panel will populate after Supabase is connected and detections are saved."}
          </p>
        </div>
      ) : (
        <div className="dataset-grid">
          {runs.map((run) => (
            <article key={run.id} className="dataset-card">
              <div className="dataset-thumb-shell">
                {run.annotated_image_url || run.original_image_url ? (
                  <img
                    className="dataset-thumb"
                    src={run.annotated_image_url || run.original_image_url}
                    alt={`${run.source_label} dataset preview`}
                  />
                ) : (
                  <div className="dataset-thumb dataset-thumb-fallback">
                    <span>No preview</span>
                  </div>
                )}
              </div>

              <div className="dataset-card-body">
                <div className="dataset-card-topline">
                  <span className="label-pill">{run.source_type}</span>
                  <span className="dataset-time">{formatTimestamp(run.created_at)}</span>
                </div>

                <h3>{run.source_label}</h3>

                <div className="dataset-meta">
                  <span>{run.object_count} objects</span>
                  <span>{run.unique_class_count} classes</span>
                  <span>{run.inference_ms ? `${run.inference_ms} ms` : "--"}</span>
                </div>

                {run.labels?.length ? (
                  <div className="dataset-labels">
                    {run.labels.slice(0, 5).map((label) => (
                      <span key={`${run.id}-${label}`} className="label-pill">
                        {label}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}

export default DatasetPanel;
