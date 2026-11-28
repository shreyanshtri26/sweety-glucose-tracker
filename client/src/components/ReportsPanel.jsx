import React from 'react';
import MonthlyChart from './MonthlyChart';

function StatCard({ title, subtitle, stats }) {
  return (
    <div className="stat-card">
      <div className="stat-card-header">
        <h3>{title}</h3>
        <span className="muted-text">{subtitle}</span>
      </div>
      {stats.count === 0 ? (
        <p className="empty-state">No readings recorded for this period.</p>
      ) : (
        <dl className="stat-grid">
          <div>
            <dt>Average</dt>
            <dd>{stats.average} mg/dl</dd>
          </div>
          <div>
            <dt>Highest</dt>
            <dd>{stats.highest} mg/dl</dd>
          </div>
          <div>
            <dt>Lowest</dt>
            <dd>{stats.lowest} mg/dl</dd>
          </div>
          <div>
            <dt>Readings</dt>
            <dd>{stats.count}</dd>
          </div>
        </dl>
      )}
    </div>
  );
}

export default function ReportsPanel({ report, selectedDate, onDateChange, loading }) {
  return (
    <section className="card">
      <div className="card-header-row">
        <h2>Reports</h2>
        <div className="date-picker-inline">
          <label htmlFor="report-date">Selected date:</label>
          <input
            id="report-date"
            type="date"
            value={selectedDate}
            onChange={(e) => onDateChange(e.target.value)}
          />
        </div>
      </div>

      {loading && <p className="muted-text">Loading reports...</p>}

      {report && (
        <>
          <div className="reports-grid">
            <StatCard
              title="Daily"
              subtitle={report.daily.range.startDate}
              stats={report.daily}
            />
            <StatCard
              title="Month-to-date"
              subtitle={`${report.monthToDate.range.startDate} to ${report.monthToDate.range.endDate}`}
              stats={report.monthToDate}
            />
            <StatCard
              title="Monthly (Previous)"
              subtitle={`${report.monthly.range.startDate} to ${report.monthly.range.endDate}`}
              stats={report.monthly}
            />
          </div>

          <div className="daily-breakdown">
            <h3>Readings on {report.daily.range.startDate}</h3>
            {report.daily.readings.length === 0 ? (
              <p className="empty-state">
                No readings logged on {report.daily.range.startDate}.
              </p>
            ) : (
              <ul className="slot-list">
                {report.daily.readings.map((r) => (
                  <li key={r.id} className="slot-item">
                    <span>{r.slot}</span>
                    <strong>{r.value} mg/dl</strong>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <MonthlyChart chartData={report.chartData} />
        </>
      )}
    </section>
  );
}
