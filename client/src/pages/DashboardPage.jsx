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
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });
  const [selectedDate, setSelectedDate] = useState(getTodayDateString());
  const [report, setReport] = useState(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [editingReading, setEditingReading] = useState(null);
  const [pageError, setPageError] = useState('');

  const loadReadings = useCallback(async (page = 1) => {
    const res = await api.getReadings(page, 20);
    setReadings(res.readings || []);
    setPagination(res.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 });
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
    loadReadings(1).catch((err) => setPageError(err.message));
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

  const handleSaveReading = async (payload) => {
    setPageError('');
    if (editingReading) {
      await api.updateReading(editingReading.id, payload);
      setEditingReading(null);
    } else {
      await api.createReading(payload);
    }
    await Promise.all([loadReadings(pagination.page), loadReport(selectedDate)]);
  };

  const handleDeleteReading = async (id) => {
    setPageError('');
    try {
      await api.deleteReading(id);
      if (editingReading && editingReading.id === id) {
        setEditingReading(null);
      }
      await Promise.all([loadReadings(pagination.page), loadReport(selectedDate)]);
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
      />
      <ReadingsList
        readings={readings}
        pagination={pagination}
        onPageChange={(nextPage) => loadReadings(nextPage)}
        onEdit={(reading) => setEditingReading(reading)}
        onDelete={handleDeleteReading}
      />
    </main>
  );
}
