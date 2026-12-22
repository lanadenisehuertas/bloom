import { RouterProvider } from 'react-router-dom'
import { OpeningScreen } from './components/OpeningScreen'
import { router } from './router'

export function App() {
  return (
    <>
      <OpeningScreen />
      <RouterProvider router={router} />
    </>
  )
}
