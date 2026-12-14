import { WorkflowCanvas } from '@/canvas/WorkflowCanvas'
import { Toaster } from '@/components/ui/sonner'

function App() {
  return (
    <main className="flex h-screen w-screen overflow-hidden">
      <div className="min-w-0 flex-1">
        <WorkflowCanvas />
      </div>
      <aside aria-label="Inspector" className="w-96 shrink-0 border-l" />
      <Toaster theme="light" />
    </main>
  )
}

export default App
