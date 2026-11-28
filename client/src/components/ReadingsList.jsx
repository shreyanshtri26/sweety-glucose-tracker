import React from 'react';

function getGlucoseStatus(value) {
  if (value < 70) return { label: 'Low', class: 'glucose-low' };
  if (value > 180) return { label: 'High', class: 'glucose-high' };
  return { label: 'Normal', class: 'glucose-normal' };
}

export default function ReadingsList({
  readings,
  pagination,
  onPageChange,
  onEdit,
  onDelete,
}) {
  return (
    <section className="card">
      <div className="card-header-row">
        <h2>Recent Readings</h2>
        <span className="muted-text">{pagination.total} total</span>
      </div>

      {readings.length === 0 ? (
        <p className="empty-state">
          No readings logged yet. Add your first blood glucose reading above!
        </p>
      ) : (
        <>
          <div className="table-wrap">
            <table className="readings-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Time Slot</th>
                  <th>Glucose (mg/dl)</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {readings.map((reading) => {
                  const status = getGlucoseStatus(reading.value);
                  return (
                    <tr key={reading.id}>
                      <td>{reading.date}</td>
                      <td>
                        <span className="slot-badge">{reading.slot}</span>
                      </td>
                      <td>
                        <strong>{reading.value}</strong> mg/dl
                      </td>
                      <td>
                        <span className={`status-badge ${status.class}`}>
                          {status.label}
                        </span>
                      </td>
                      <td className="actions-cell">
                        <button
                          type="button"
                          className="btn btn-small btn-secondary"
                          onClick={() => onEdit(reading)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-small btn-danger"
                          onClick={() => onDelete(reading.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="pagination">
              <button
                type="button"
                className="btn btn-small btn-secondary"
                disabled={pagination.page <= 1}
                onClick={() => onPageChange(pagination.page - 1)}
              >
                Previous
              </button>
              <span className="muted-text">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                type="button"
                className="btn btn-small btn-secondary"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => onPageChange(pagination.page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
