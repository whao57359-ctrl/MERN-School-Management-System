import React from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { useSelector } from 'react-redux';
import Homepage from './pages/Homepage';
import AdminDashboard from './pages/admin/AdminDashboard';
import StudentDashboard from './pages/student/StudentDashboard';
import TeacherDashboard from './pages/teacher/TeacherDashboard';
import ParentDashboard from './pages/parent/ParentDashboard';
import ParentLogin from './pages/parent/ParentLogin';
import LoginPage from './pages/LoginPage';
import AdminRegisterPage from './pages/admin/AdminRegisterPage';
import ChooseUser from './pages/ChooseUser';
import { isProductionAdminOnly, isPublicAuthEntryDisabled } from './config/publicAuthEntry';

const App = () => {
  const { currentRole } = useSelector(state => state.user);

  return (
    <Router>
      {currentRole === null &&
        <Routes>
          <Route path="/" element={isProductionAdminOnly ? <Navigate to="/Adminlogin" replace /> : <Homepage />} />
          {!isProductionAdminOnly &&
            <Route path="/choose" element={<ChooseUser visitor="normal" />} />}
          {!isProductionAdminOnly && !isPublicAuthEntryDisabled &&
            <Route path="/chooseasguest" element={<ChooseUser visitor="guest" />} />}

          <Route path="/Adminlogin" element={<LoginPage role="Admin" />} />
          {!isProductionAdminOnly &&
            <Route path="/Studentlogin" element={<LoginPage role="Student" />} />}
          {!isProductionAdminOnly &&
            <Route path="/Teacherlogin" element={<LoginPage role="Teacher" />} />}
          {!isProductionAdminOnly && !isPublicAuthEntryDisabled &&
            <Route path="/Parentlogin" element={<ParentLogin />} />}

          {!isProductionAdminOnly && !isPublicAuthEntryDisabled &&
            <Route path="/Adminregister" element={<AdminRegisterPage />} />}

          <Route path="/Admin/*" element={<Navigate to="/Adminlogin" replace />} />
          <Route path='*' element={<Navigate to={isProductionAdminOnly ? "/Adminlogin" : "/"} replace />} />
        </Routes>}

      {currentRole === "Admin" &&
        <>
          <AdminDashboard />
        </>
      }

      {currentRole === "Student" && !isProductionAdminOnly &&
        <>
          <StudentDashboard />
        </>
      }

      {currentRole === "Parent" && !isProductionAdminOnly &&
        <>
          <ParentDashboard />
        </>
      }

      {currentRole === "Teacher" && !isProductionAdminOnly &&
        <>
          <TeacherDashboard />
        </>
      }

      {isProductionAdminOnly && currentRole !== null && currentRole !== "Admin" &&
        <Routes>
          <Route path="*" element={<LoginPage role="Admin" />} />
        </Routes>
      }
    </Router>
  )
}

export default App
