import * as dotenv from 'dotenv'
dotenv.config()
import { setupExpressServer } from 'server/server'
import { attachRealtime } from 'server/realtime'

const hostname = process.env.HOSTNAME
const port = process.env.PORT

setupExpressServer().then((server) => {
  const httpServer = server.listen(port, () => {
    console.log(`Beachline backend running on ${hostname}:${port}/`)
  })
  attachRealtime(httpServer)
})
