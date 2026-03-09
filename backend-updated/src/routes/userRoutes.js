import { Router } from 'express';
import { authRequired } from '../middleware/auth.js';
import { getMe, updateMe, changePassword } from '../controllers/userController.js';

const r = Router();

r.get('/me',              authRequired, getMe);
r.patch('/me',            authRequired, updateMe);
r.post('/change-password',authRequired, changePassword);

export default r;