import express from 'express';
import {
  createCourse,
  getCourses,
  getCourse,
  updateCourse,
  deleteCourse,
  enrollInCourse,
  removeStudent,
  getEnrolledCourses,
  getInstructorCourses,
} from '../controllers/courseController';
import { protect, restrictTo } from '../middlewares/auth';
import { checkDbConnection } from '../middlewares/dbCheck';

const router = express.Router();

router.use(checkDbConnection);

// Routes that read req.user must run protect first: restrictTo only checks the role
// of a user that protect has already loaded.
router.get('/enrolled', protect, getEnrolledCourses);
router.get('/', getCourses);

router.get('/instructor', protect, getInstructorCourses);

router.post('/', protect, restrictTo('admin'), createCourse);
router.get('/:id', getCourse);
router.put('/:id', protect, restrictTo('admin'), updateCourse);
router.delete('/:id', protect, restrictTo('admin'), deleteCourse);
router.post('/:id/enroll', protect, enrollInCourse);
router.delete('/:id/students/:studentId', protect, restrictTo('admin'), removeStudent);

export default router;