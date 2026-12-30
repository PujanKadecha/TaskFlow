import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const COLORS = ["#6366f1", "#f59e0b", "#06b6d4", "#10b981"];

const STATUS_LABELS = {
  todo: "To Do",
  "in-progress": "In Progress",
  "in-review": "In Review",
  completed: "Completed",
};

const PRIORITY_LABELS = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

const normalizeData = (source, labels) => {
  if (!source) return [];

  if (Array.isArray(source)) {
    return source.map((item) => ({
      name: labels[item._id] || item._id || item.name,
      value: item.count ?? item.total ?? item.value ?? 0,
    }));
  }

  return Object.entries(source).map(([key, value]) => ({
    name: labels[key] || key,
    value:
      typeof value === "object" ? (value.count ?? value.total ?? 0) : value,
  }));
};

export default function DashboardCharts({ tasksByStatus, tasksByPriority }) {
  const statusData = normalizeData(tasksByStatus, STATUS_LABELS);
  const priorityData = normalizeData(tasksByPriority, PRIORITY_LABELS);

  return (
    <section className="dashboard-analytics">
      <div className="dashboard-analytics-card">
        <div className="dashboard-analytics-heading">
          <div>
            <h3>Tasks Overview</h3>
            <p>Tasks grouped by their current status</p>
          </div>
        </div>

        {statusData.length > 0 ? (
          <div className="dashboard-chart">
            <ResponsiveContainer width="100%" height={260}>
              <BarChart
                data={statusData}
                margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#e2e8f0"
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#64748b" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip />
                <Bar
                  dataKey="value"
                  name="Tasks"
                  fill="#6366f1"
                  radius={[6, 6, 0, 0]}
                  barSize={38}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="dashboard-chart-empty">
            No task status data available.
          </p>
        )}
      </div>

      <div className="dashboard-analytics-card">
        <div className="dashboard-analytics-heading">
          <div>
            <h3>Priority Distribution</h3>
            <p>Tasks grouped by priority</p>
          </div>
        </div>

        {priorityData.some((item) => item.value > 0) ? (
          <>
            <div className="dashboard-chart">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={priorityData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                  >
                    {priorityData.map((item, index) => (
                      <Cell
                        key={item.name}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="dashboard-chart-legend">
              {priorityData.map((item, index) => (
                <div key={item.name}>
                  <span
                    className="dashboard-chart-legend-dot"
                    style={{
                      backgroundColor: COLORS[index % COLORS.length],
                    }}
                  />
                  <span>{item.name}</span>
                  <strong>{item.value}</strong>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="dashboard-chart-empty">No priority data available.</p>
        )}
      </div>
    </section>
  );
}
