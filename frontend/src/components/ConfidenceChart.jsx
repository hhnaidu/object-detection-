import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const barColors = ["#ff7a18", "#ffb347", "#ff9150", "#ffa552", "#ffca7a"];

function ConfidenceChart({ data }) {
  if (!data.length) {
    return (
      <div className="empty-state empty-state-compact">
        <p>Confidence scores will appear here after the first inference.</p>
      </div>
    );
  }

  return (
    <div className="chart-shell">
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data} margin={{ top: 8, right: 12, left: -16, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(90, 70, 42, 0.15)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} />
          <YAxis
            tickLine={false}
            axisLine={false}
            domain={[0, 1]}
            tickFormatter={(value) => `${Math.round(value * 100)}%`}
          />
          <Tooltip
            cursor={{ fill: "rgba(255, 122, 24, 0.08)" }}
            formatter={(value, name) => {
              if (name === "averageConfidence") {
                return [`${(value * 100).toFixed(1)}%`, "Average confidence"];
              }

              return [value, "Detections"];
            }}
          />
          <Bar dataKey="averageConfidence" radius={[12, 12, 4, 4]}>
            {data.map((entry, index) => (
              <Cell key={entry.label} fill={barColors[index % barColors.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default ConfidenceChart;

