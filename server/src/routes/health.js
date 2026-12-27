import { Router } from 'express'

const router = Router()

router.get('/health', (_request, response) => {
  response.json({ data: { ok: true } })
})

export default router
