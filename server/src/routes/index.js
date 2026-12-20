import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import authRoutes from './authRoutes.js';
import moduleRoutes from './moduleRoutes.js';
import superadminRoutes from './superadminRoutes.js';
import hospitalRoutes from './hospitalRoutes.js';
import userRoutes from './userRoutes.js';
import roleRoutes from './roleRoutes.js';
import dashboardRoutes from './dashboardRoutes.js';
import auditRoutes from './auditRoutes.js';
import enquiryRoutes from './enquiryRoutes.js';
import clinicalRoutes from './clinicalRoutes.js';

const apiRouter = Router();

apiRouter.use('/health', healthRoutes);
apiRouter.use('/auth', authRoutes);
apiRouter.use('/modules', moduleRoutes);
apiRouter.use('/superadmin', superadminRoutes);
apiRouter.use('/hospital', hospitalRoutes);
apiRouter.use('/users', userRoutes);
apiRouter.use('/roles', roleRoutes);
apiRouter.use('/dashboard', dashboardRoutes);
apiRouter.use('/audit', auditRoutes);
apiRouter.use('/enquiries', enquiryRoutes);
apiRouter.use('/clinical', clinicalRoutes);

export default apiRouter;
