import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { getTodayDateString } from '../utils/validation';
import ReadingForm from '../components/ReadingForm';
import ReadingsList from '../components/ReadingsList';
import ReportsPanel from '../components/ReportsPanel';
import DoctorDashboard from '../components/DoctorDashboard';

export default function DashboardPage() {
  const { user } = useAuth();
  const [readings, setReadings] = useState([]);
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [report, setReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [pageError, setPageError] = useState('');

  // Load every reading (server caps at 100/page) so search/sort/filter work on the full set.
  const loadReadings = useCallback(async () => {
    const first = await api.getReadings(1, 100);
    let all = first.readings || [];
    const pages = first.pagination?.totalPages || 1;
    for (let p = 2; p <= pages; p += 1) {
      const res = await api.getReadings(p, 100);
      all = all.concat(res.readings || []);
    }
    setReadings(all);
  }, []);

  const loadReport = useCallback(async (date) => {
    setReportLoading(true);
    try {
      const res = await api.getReports(date);
      setReport(res);
    } finally {
      setReportLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user?.role === 'doctor') return;
    loadReadings().catch((err) => setPageError(err.message));
  }, [user, loadReadings]);

  useEffect(() => {
    if (user?.role === 'doctor') return;
    loadReport(selectedDate).catch((err) => setPageError(err.message));
  }, [user, selectedDate, loadReport]);

  if (user?.role === 'doctor') {
    return (
      <main className="container">
        <DoctorDashboard />
      </main>
    );
  }

  const handleSaveReading = async (payload, target) => {
    setPageError('');
    if (target) {
      await api.updateReading(target.id, payload);
    } else {
      await api.createReading(payload);
    }
    setEditingReading(null);
    await Promise.all([loadReadings(), loadReport(selectedDate)]);
  };

  const handleDeleteReading = async (id) => {
    setPageError('');
    try {
      await api.deleteReading(id);
      if (editingReading && editingReading.id === id) {
        setEditingReading(null);
      }
      await Promise.all([loadReadings(), loadReport(selectedDate)]);
    } catch (err) {
      setPageError(err.message);
    }
  };

  return (
    <main className="container stack">
      {pageError && (
        <p className="error-banner" role="alert">
          {pageError}
        </p>
      )}
      <ReadingForm
        onSubmit={handleSaveReading}
        editingReading={editingReading}
        onCancelEdit={() => setEditingReading(null)}
        existingReadings={readings}
      />
      <ReportsPanel
        report={report}
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        loading={reportLoading}
        allReadings={readings}
      />
      <ReadingsList
        readings={readings}
        onEdit={(reading) => setEditingReading(reading)}
        onDelete={handleDeleteReading}
      />
    </main>
  );
}
