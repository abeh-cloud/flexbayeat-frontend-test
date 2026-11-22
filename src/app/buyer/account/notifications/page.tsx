'use client';

import { NotificationPage } from '@/features/Notification/components/NotificationPage'
import { api } from '@/lib/api'
import { useEffect } from 'react'

const Notifications = () => {

      // send a test notification to the all api 
    // /notification/test-all and log to see all notification type enums
    
    // useEffect(()=>{
    //     const res = api.post("/notification/test-all")
    //     console.log("Notifications responses for all 20", res)
    // }, [])


  return <NotificationPage preferencesHref="/buyer/account/notifications/preference" />
}

export default Notifications
