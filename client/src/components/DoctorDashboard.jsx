import React, { useEffect, useState } from 'react';
import { api } from '../api/client';
import { getTodayDateString } from '../utils/validation';
import ReportsPanel from './ReportsPanel';

export default function DoctorDashboard() {
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getDoctorPatients()
      .then((res) => {
        setPatients(res.patients || []);
        if (res.patients && res.patients.length > 0) {
          setSelectedPatientId(String(res.patients[0].id));
        }
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!selectedPatientId) return;
    setLoading(true);
    setError('');
    api
      .getPatientReport(selectedPatientId, selectedDate)
      .then((res) => setReport(res.report))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [selectedPatientId, selectedDate]);

  return (
    <div className="stack">
      <section className="card">
        <div className="card-header-row">
          <h2>Assigned Patients</h2>
          {patients.length > 0 && (
            <select
              aria-label="Select patient"
              value={selectedPatientId}
              onChange={(e) => setSelectedPatientId(e.target.value)}
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.email}) — {p.total_readings} readings
                </option>
              ))}
            </select>
          )}
        </div>
        {error && <p className="error-banner">{error}</p>}
        {patients.length === 0 && !error && (
          <p className="empty-state">No patients are assigned to your doctor account yet.</p>
        )}
      </section>

      {selectedPatientId && (
        <ReportsPanel
          report={report}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          loading={loading}
        />
      )}
    </div>
  );
}
