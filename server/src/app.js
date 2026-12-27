import express from 'express'
import cors from 'cors'
import healthRouter from './routes/health.js'
import { loginRouter, authRouter } from './routes/auth.routes.js'
import { requireAuth } from './middleware/auth.js'
import { errorMiddleware } from './middleware/error.js'
import { plansRouter } from './routes/plans.routes.js'
import { membersRouter } from './routes/members.routes.js'
import { paymentsRouter } from './routes/payments.routes.js'
import { attendanceRouter } from './routes/attendance.routes.js'
import { dashboardRouter } from './routes/dashboard.routes.js'

const app = express()

app.use(cors())
app.use(express.json())
app.use('/api', healthRouter)
app.use('/api/auth', loginRouter)
app.use('/api', requireAuth)
app.use('/api/auth', authRouter)
app.use('/api/plans', plansRouter)
app.use('/api/members', membersRouter)
app.use('/api/payments', paymentsRouter)
app.use('/api/attendance', attendanceRouter)
app.use('/api/dashboard', dashboardRouter)
app.use(errorMiddleware)

export default app
