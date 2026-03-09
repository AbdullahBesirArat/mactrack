import { Router } from 'express';
import { authRequired, requireRole } from '../middleware/auth.js';
import { listDevices, createDevice, deleteDevice, exportCSV } from '../controllers/deviceController.js';

const r = Router();

// CSV export — auth gerekmez (ya da eklenebilir), ama /export.csv path'i /:id'den önce gelmeli!
r.get('/export.csv', exportCSV);

r.get('/',    listDevices);
r.post('/',   authRequired, createDevice);
r.delete('/:id', authRequired, deleteDevice);

export default r;