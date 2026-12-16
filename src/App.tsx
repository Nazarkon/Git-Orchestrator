import { WorkflowCanvas } from '@/canvas/WorkflowCanvas'
import { Toaster } from '@/components/ui/sonner'
import { PropertyInspector } from '@/inspector/PropertyInspector'

function App() {
  return (
    <main className="flex h-screen w-screen overflow-hidden">
      <div className="min-w-0 flex-1">
        <WorkflowCanvas />
      </div>
      {/* `nokey` keeps Delete and Backspace in here from removing the canvas selection. */}
      <aside aria-label="Inspector" className="nokey w-96 shrink-0 overflow-y-auto border-l p-4">
        <PropertyInspector />
      </aside>
      <Toaster theme="light" />
    </main>
  )
}

export default App
