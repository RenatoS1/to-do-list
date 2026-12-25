import { useEffect, useState } from 'react'
import { TaskContext } from './TaskContext.js'
import { useAuth } from '../hooks/useAuth'

export const TaskProvider = ({ children }) => {
  const { user } = useAuth()
  const userId = user?.id
  const [taskState, setTaskState] = useState({ userId: null, tasks: [] })

  useEffect(() => {
    if (!userId) {
      setTaskState({ userId: null, tasks: [] })
      return
    }

    const storageKey = `tasks:${userId}`
    const savedTasks = localStorage.getItem(storageKey)
    if (!savedTasks) {
      setTaskState({ userId, tasks: [] })
      return
    }

    try {
      const tasks = JSON.parse(savedTasks)
      setTaskState({
        userId,
        tasks: Array.isArray(tasks) ? tasks : []
      })
    } catch (error) {
      console.error(`Não foi possível ler as tarefas salvas em "${storageKey}":`, error)
      localStorage.removeItem(storageKey)
      setTaskState({ userId, tasks: [] })
    }
  }, [userId])

  const tasks = taskState.userId === userId ? taskState.tasks : []

  useEffect(() => {
    if (userId && taskState.userId === userId) {
      localStorage.setItem(`tasks:${userId}`, JSON.stringify(taskState.tasks))
    }
  }, [taskState, userId])

  const addTask = (taskText) => {
    if (!userId || !taskText.trim()) return

    const newTask = {
      id: Date.now(),
      text: taskText.trim(),
      completed: false,
      createdAt: new Date().toISOString()
    }
    setTaskState(current =>
      current.userId === userId
        ? { ...current, tasks: [...current.tasks, newTask] }
        : current
    )
  }

  const removeTask = (taskId) => {
    setTaskState(current =>
      current.userId === userId
        ? { ...current, tasks: current.tasks.filter(task => task.id !== taskId) }
        : current
    )
  }

  const toggleTask = (taskId) => {
    setTaskState(current =>
      current.userId === userId
        ? {
          ...current,
          tasks: current.tasks.map(task =>
            task.id === taskId
              ? { ...task, completed: !task.completed }
              : task
          )
        }
        : current
    )
  }

  const value = {
    tasks,
    addTask,
    removeTask,
    toggleTask
  }

  return (
    <TaskContext.Provider value={value}>
      {children}
    </TaskContext.Provider>
  )
} 