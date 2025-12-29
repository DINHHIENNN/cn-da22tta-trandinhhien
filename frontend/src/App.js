// File: src/App.js (ĐÃ CẬP NHẬT)

import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider } from "./context/AuthContext";
import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import ProtectedRoute from "./components/ProtectedRoute";

// Import các trang
import Home from "./pages/Home/Home";
import Courses from "./pages/Courses/Courses";
import Login from "./pages/auth/Login";
import Register from "./pages/Register/Register";
import CourseDetail from "./pages/CourseDetail/CourseDetail";
import MyLearning from "./pages/Student/MyLearning"; // <-- IMPORT MỚI
// Teacher pages
import ManageCourses from "./pages/Teacher/ManageCourses";
import ManageLessons from "./pages/Teacher/ManageLessons";
import Students from "./pages/Teacher/Students";
import LessonAssignments from "./pages/Teacher/LessonAssignments";
import Stats from "./pages/Teacher/Stats";
import AssignmentSubmissions from "./pages/Teacher/AssignmentSubmissions";
import LessonView from "./pages/CourseDetail/LessonView";
import AssignmentDetail from "./pages/Assignment/AssignmentDetail";
import Profile from "./pages/Profile/Profile";
import UserManagement from "./pages/Admin/UserManagement/UserManagement";

function App() {
  return (
    <AuthProvider>
      <Router>
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/courses" element={<Courses />} />

          {/* ROUTE CHI TIẾT KHÓA HỌC (THAM SỐ ĐỘNG) */}
          <Route path="/courses/:makhoahoc" element={<CourseDetail />} />

          {/* ROUTE XEM BÀI HỌC */}
          <Route path="/courses/:makhoahoc/lessons/:mabaihoc" element={<LessonView />} />
          <Route path="/assignments/:mabaitap" element={<AssignmentDetail />} />

          {/* ROUTE KHÓA HỌC CỦA TÔI */}
          <Route path="/my-learning" element={<ProtectedRoute><MyLearning /></ProtectedRoute>} />

          {/* Teacher area */}
          <Route
            path="/teacher/courses"
            element={<ProtectedRoute roles={[1, 2, 3]}><ManageCourses /></ProtectedRoute>}
          />
          <Route
            path="/teacher/courses/:makhoahoc/lessons"
            element={<ProtectedRoute roles={[1, 2, 3]}><ManageLessons /></ProtectedRoute>}
          />
          <Route
            path="/teacher/courses/:makhoahoc/lessons/:mabaihoc/assignments"
            element={<ProtectedRoute roles={[1, 2, 3]}><LessonAssignments /></ProtectedRoute>}
          />
          <Route
            path="/teacher/courses/:makhoahoc/lessons/:mabaihoc/assignments/:mabaitap/submissions"
            element={<ProtectedRoute roles={[1, 2, 3]}><AssignmentSubmissions /></ProtectedRoute>}
          />
          <Route
            path="/teacher/courses/:makhoahoc/students"
            element={<ProtectedRoute roles={[1, 2, 3]}><Students /></ProtectedRoute>}
          />
          <Route
            path="/teacher/stats"
            element={<ProtectedRoute roles={[1, 2, 3]}><Stats /></ProtectedRoute>}
          />

          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="/admin/users" element={<ProtectedRoute roles={[3]}><UserManagement /></ProtectedRoute>} />
        </Routes>
        <Footer />
        <ToastContainer
          position="top-right"
          autoClose={2000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
        />
      </Router>
    </AuthProvider>
  );
}

export default App;