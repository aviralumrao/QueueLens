import { Client } from '@stomp/stompjs';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from './auth.jsx';
import { getAuthorizationHeader, hasCredentials } from './api.js';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function useBookingUpdates(onUpdate, { admin = false, personal = false, schedule = false } = {}) {
  const { user } = useAuth();
  const onUpdateRef = useRef(onUpdate);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  useEffect(() => {
    if (!user || !hasCredentials()) {
      setConnected(false);
      return undefined;
    }

    const backendUrl = API_BASE_URL || window.location.origin;
    const brokerURL = `${backendUrl.replace(/^http/, 'ws')}/ws`;
    const client = new Client({
      brokerURL,
      connectHeaders: { Authorization: getAuthorizationHeader() },
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        setConnected(true);
        const receiveUpdate = (message) => {
          let update;
          try {
            update = JSON.parse(message.body);
          } catch (error) {
            console.error('Received an invalid booking update:', error);
            return;
          }
          onUpdateRef.current(update);
        };

        if (schedule) client.subscribe('/topic/schedule', receiveUpdate);
        if (personal) client.subscribe('/user/queue/bookings', receiveUpdate);
        if (admin && user.role === 'ADMIN') client.subscribe('/topic/admin/bookings', receiveUpdate);
      },
      onWebSocketClose: () => setConnected(false),
      onStompError: (frame) => {
        setConnected(false);
        console.error('Booking updates connection failed:', frame.headers.message);
      },
    });

    client.activate();
    return () => {
      setConnected(false);
      void client.deactivate();
    };
  }, [admin, personal, schedule, user]);

  return connected;
}
