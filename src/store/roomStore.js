import { initialRooms } from '../data/rooms';

// Получаем список комнат
export function getRooms() {
return initialRooms;
}

// Находим комнату по её ID
export function getRoomById(roomId) {
return initialRooms.find((room) => room.id === roomId);
}