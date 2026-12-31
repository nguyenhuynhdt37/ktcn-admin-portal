import axios from 'axios'
import type { AxiosError, InternalAxiosRequestConfig } from 'axios'
import { env } from '@/app/config/env'
import { useAuthStore } from '@/stores/authStore'
import { toast } from 'sonner'
import { shrinkImage } from '@/shared/utils/uploadImage'

declare module 'axios' {
  interface AxiosRequestConfig {
    /** Cạnh dài tối đa của ảnh khi gọi API tải tệp. */
    maxImageEdge?: number
  }
}

const UPLOAD_PATH = '/admin/media/upload'
/** Tệp tối đa 10MB; đường truyền tới máy chủ có lúc chậm nên phải chờ lâu hơn các yêu cầu khác. */
const UPLOAD_TIMEOUT = 300000

export const httpClient = axios.create({
  baseURL: env.VITE_API_URL,
  timeout: 20000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

let isRefreshing = false
let failedQueue: { resolve: () => void; reject: (err: unknown) => void }[] = []

const processQueue = (error: unknown) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else {
      prom.resolve()
    }
  })
  failedQueue = []
}

httpClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    if (config.url === UPLOAD_PATH && config.data instanceof FormData) {
      config.timeout = UPLOAD_TIMEOUT
      const file = config.data.get('file')
      if (file instanceof File) {
        const smaller = await shrinkImage(file, config.maxImageEdge)
        if (smaller !== file) config.data.set('file', smaller, smaller.name)
      }
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

const redirectToLogin = () => {
  if (window.location.pathname !== '/login') {
    window.location.href = '/login'
  }
}

httpClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as (InternalAxiosRequestConfig & { _retry?: boolean }) | undefined

    if (error.response?.status === 401 && originalRequest) {
      const responseData = error.response?.data as { success?: boolean; error?: { code?: string; message?: string } } | undefined
      const errorCode = responseData?.error?.code

      // If the refresh request itself fails with 401
      if (originalRequest.url?.includes('/auth/refresh')) {
        useAuthStore.getState().logout()
        redirectToLogin()
        return Promise.reject(error)
      }

      // If we already tried to retry once and it fails again
      if (originalRequest._retry) {
        useAuthStore.getState().logout()
        const errorMessage = responseData?.error?.message || 'Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.'
        toast.error(errorMessage)
        redirectToLogin()
        return Promise.reject(error)
      }

      // First time 401, check error code
      if (errorCode === 'EXPIRED_ACCESS_TOKEN') {
        if (isRefreshing) {
          return new Promise<void>((resolve, reject) => {
            failedQueue.push({ resolve, reject })
          })
            .then(() => {
              return httpClient(originalRequest)
            })
            .catch((err) => Promise.reject(err))
        }

        originalRequest._retry = true
        isRefreshing = true

        try {
          await axios.post(
            `${env.VITE_API_URL}/auth/refresh`,
            {},
            { withCredentials: true, timeout: 20000 }
          )

          processQueue(null)
          isRefreshing = false

          return httpClient(originalRequest)
        } catch (refreshError) {
          processQueue(refreshError)
          isRefreshing = false
          useAuthStore.getState().logout()
          redirectToLogin()
          return Promise.reject(refreshError)
        }
      } else {
        // Other 401 errors (e.g. INACTIVE_USER, INVALID_ACCESS_TOKEN)
        useAuthStore.getState().logout()
        
        // Skip toast & redirect for login endpoint itself so the form can handle credentials/status errors
        if (!originalRequest.url?.includes('/auth/login')) {
          const errorMessage = responseData?.error?.message || 'Phiên làm việc không hợp lệ hoặc đã hết hạn'
          toast.error(errorMessage)
          redirectToLogin()
        }
        return Promise.reject(error)
      }
    }

    const isCanceled = axios.isCancel(error)
    const isRefreshCall = originalRequest?.url?.includes('/auth/refresh')
    const isUnauthorized = error.response?.status === 401

    if (!isCanceled && !isRefreshCall && !isUnauthorized) {
      const responseData = error.response?.data as { error?: { message?: string }; message?: string } | undefined
      const errorMessage =
        responseData?.error?.message ||
        responseData?.message ||
        (error.code === 'ECONNABORTED' && 'Đường truyền quá chậm, yêu cầu đã hết thời gian chờ. Vui lòng thử lại.') ||
        error.message ||
        'Đã xảy ra lỗi hệ thống'
      toast.error(errorMessage)
    }

    return Promise.reject(error)
  }
)
