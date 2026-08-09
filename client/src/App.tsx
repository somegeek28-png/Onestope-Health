import { Routes, Route, Navigate } from 'react-router-dom';
import { DashboardShell } from './components/layout/DashboardShell';
import { PublicOnly, RequireAuth, RoleRoute } from './components/layout/Guards';
import { useAuth } from './lib/auth';

import Landing from './pages/landing/Landing';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import RegisterProfessional from './pages/auth/RegisterProfessional';
import VerifyHealthId from './pages/verify/VerifyHealthId';
import FindDoctors from './pages/verify/FindDoctors';

import PatientDashboard from './pages/patient/PatientDashboard';
import HealthCardPage from './pages/patient/HealthCardPage';
import MedicalRecordsPage from './pages/patient/MedicalRecordsPage';
import MedicationsPage from './pages/patient/MedicationsPage';
import AppointmentsPage from './pages/patient/AppointmentsPage';
import PrivacyPage from './pages/patient/PrivacyPage';

import AiPage from './pages/AiPage';
import ProfilePage from './pages/ProfilePage';
import NotificationsPage from './pages/NotificationsPage';

import DoctorDashboard from './pages/doctor/DoctorDashboard';
import DoctorPatients from './pages/doctor/DoctorPatients';
import DoctorPatientView from './pages/doctor/DoctorPatientView';
import DoctorAddRecord from './pages/doctor/DoctorAddRecord';
import VerifyPatientPage from './pages/doctor/VerifyPatientPage';
import DoctorAppointments from './pages/doctor/DoctorAppointments';
import DoctorAccess from './pages/doctor/DoctorAccess';

import PharmacistDashboard from './pages/pharmacist/PharmacistDashboard';
import DispensePage from './pages/pharmacist/DispensePage';

import AdminDashboard from './pages/admin/AdminDashboard';
import VerifyProfessionals from './pages/admin/VerifyProfessionals';
import ManagePatients from './pages/admin/ManagePatients';
import ManageHospitals from './pages/admin/ManageHospitals';
import AuditLogs from './pages/admin/AuditLogs';
import ManageConsents from './pages/admin/ManageConsents';

function HomeRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  if (user.role === 'doctor') return <Navigate to="/app/dashboard" replace />;
  if (user.role === 'pharmacist') return <Navigate to="/app/dashboard" replace />;
  if (user.role === 'admin') return <Navigate to="/app/dashboard" replace />;
  return <Navigate to="/app/dashboard" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/verify" element={<VerifyHealthId />} />
      <Route path="/doctors" element={<FindDoctors />} />

      <Route path="/auth/login" element={<PublicOnly><Login /></PublicOnly>} />
      <Route path="/auth/register" element={<PublicOnly><Register /></PublicOnly>} />
      <Route path="/auth/register-professional" element={<PublicOnly><RegisterProfessional /></PublicOnly>} />

      <Route path="/app" element={<RequireAuth><DashboardShell /></RequireAuth>}>
        <Route index element={<HomeRedirect />} />
        <Route path="dashboard" element={<RoleRoute roles={['patient', 'doctor', 'pharmacist', 'admin']}><HomeRedirect /></RoleRoute>} />

        <Route path="health-card" element={<RoleRoute roles={['patient']}><HealthCardPage /></RoleRoute>} />
        <Route path="medical-records" element={<RoleRoute roles={['patient']}><MedicalRecordsPage /></RoleRoute>} />
        <Route path="medications" element={<RoleRoute roles={['patient']}><MedicationsPage /></RoleRoute>} />
        <Route path="appointments" element={<RoleRoute roles={['patient']}><AppointmentsPage /></RoleRoute>} />
        <Route path="privacy" element={<RoleRoute roles={['patient']}><PrivacyPage /></RoleRoute>} />
        <Route path="ai" element={<RoleRoute roles={['patient', 'doctor']}><AiPage /></RoleRoute>} />

        <Route path="patients" element={<RoleRoute roles={['doctor']}><DoctorPatients /></RoleRoute>} />
        <Route path="patient/:patientId" element={<RoleRoute roles={['doctor']}><DoctorPatientView /></RoleRoute>} />
        <Route path="patient/:patientId/add" element={<RoleRoute roles={['doctor']}><DoctorAddRecord /></RoleRoute>} />
        <Route path="verify-patient" element={<RoleRoute roles={['doctor', 'pharmacist']}><VerifyPatientPage /></RoleRoute>} />
        <Route path="schedule" element={<RoleRoute roles={['doctor']}><DoctorAppointments /></RoleRoute>} />
        <Route path="access" element={<RoleRoute roles={['doctor', 'pharmacist']}><DoctorAccess /></RoleRoute>} />
        <Route path="dispense" element={<RoleRoute roles={['pharmacist']}><DispensePage /></RoleRoute>} />

        <Route path="verify-professionals" element={<RoleRoute roles={['admin']}><VerifyProfessionals /></RoleRoute>} />
        <Route path="manage-patients" element={<RoleRoute roles={['admin']}><ManagePatients /></RoleRoute>} />
        <Route path="manage-hospitals" element={<RoleRoute roles={['admin']}><ManageHospitals /></RoleRoute>} />
        <Route path="audit" element={<RoleRoute roles={['admin']}><AuditLogs /></RoleRoute>} />
        <Route path="manage-consents" element={<RoleRoute roles={['admin']}><ManageConsents /></RoleRoute>} />

        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<ProfilePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
