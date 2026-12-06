import { httpClient } from '@/services/http/client'
import type { SiteSettings, UpdateSiteSettingsPayload } from '../types'

export const settingService = {
  getSiteSettings: async (): Promise<SiteSettings> => {
    const response = await httpClient.get<SiteSettings>('/admin/settings')
    return response.data
  },

  updateSiteSettings: async (payload: UpdateSiteSettingsPayload): Promise<SiteSettings> => {
    const response = await httpClient.put<SiteSettings>('/admin/settings', payload)
    return response.data
  },

  uploadImage: async (file: File): Promise<{ object_key: string }> => {
    const formData = new FormData()
    formData.append('file', file)
    const response = await httpClient.post<{ object_key: string }>(
      '/admin/media/upload',
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    )
    return response.data
  },
}
