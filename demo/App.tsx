import { createSignal } from 'solid-js'
import { motion } from '../src'

export default function App() {
  const [motionValue, setMotionValue] = createSignal(0)

  return <div>
    <motion.button
      animate={{ x: motionValue() }}
      type='button'
      onClick={() => {
        setMotionValue(Math.random() * 1000)
      }}
      transition={{
        duration: 1000
      }}
    >
      Hello World
    </motion.button>
  </div>
}
