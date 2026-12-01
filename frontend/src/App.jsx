import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Admin Management Software Pages
import AdminLayout from './components/admin/AdminLayout';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AppointmentManagementPage from './pages/admin/AppointmentManagementPage';
import ServiceManagementPage from './pages/admin/ServiceManagementPage';
import StaffManagementPage from './pages/admin/StaffManagementPage';
import CustomerManagementPage from './pages/admin/CustomerManagementPage';
import BillingPaymentsPage from './pages/admin/BillingPaymentsPage';
import InventoryManagementPage from './pages/admin/InventoryManagementPage';
import ReportsPage from './pages/admin/ReportsPage';
import SettingsPage from './pages/admin/SettingsPage';
import QrBookingSettingsPage from './pages/admin/QrBookingSettingsPage';

// Customer QR Code Self-Service Booking Page (Direct Scanning Only)
import CustomerQrBookingPage from './pages/public/CustomerQrBookingPage';

// Staff Face Recognition & Biometric Attendance Terminal
import StaffAttendancePortalPage from './pages/staff/StaffAttendancePortalPage';

export default function App() {
  return (
    <Routes>
      {/* Root redirects directly to Admin Console */}
      <Route path="/" element={<Navigate to="/admin" replace />} />

      {/* Admin Login */}
      <Route path="/admin/login" element={<AdminLoginPage />} />

      {/* Staff Biometric Face Attendance Terminal */}
      <Route path="/staff/attendance" element={<StaffAttendancePortalPage />} />
      <Route path="/staff-attendance" element={<StaffAttendancePortalPage />} />

      {/* Admin Management System */}
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="appointments" element={<AppointmentManagementPage />} />
        <Route path="services" element={<ServiceManagementPage />} />
        <Route path="staff" element={<StaffManagementPage />} />
        <Route path="customers" element={<CustomerManagementPage />} />
        <Route path="billing" element={<BillingPaymentsPage />} />
        <Route path="inventory" element={<InventoryManagementPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="qr-booking" element={<QrBookingSettingsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      {/* Customer QR Code Self-Service Booking Flow */}
      <Route path="/book-qr/:salonToken" element={<CustomerQrBookingPage />} />
      <Route path="/book/:salonToken" element={<CustomerQrBookingPage />} />

      {/* Any unmatched route redirects to Admin */}
      <Route path="*" element={<Navigate to="/admin" replace />} />
    </Routes>
  );
}
