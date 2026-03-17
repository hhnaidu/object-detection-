function StatsBar({ totalObjects, uniqueClasses, inferenceMs }) {
  const cards = [
    {
      label: "Objects found",
      value: totalObjects,
      detail: "Total detections returned by YOLOv8",
    },
    {
      label: "Unique classes",
      value: uniqueClasses,
      detail: "Distinct COCO classes present in the image",
    },
    {
      label: "Inference time",
      value: inferenceMs ? `${inferenceMs} ms` : "--",
      detail: "Measured on the backend during detection",
    },
  ];

  return (
    <section className="stats-grid">
      {cards.map((card) => (
        <article key={card.label} className="stat-card">
          <p>{card.label}</p>
          <strong>{card.value}</strong>
          <span>{card.detail}</span>
        </article>
      ))}
    </section>
  );
}

export default StatsBar;

