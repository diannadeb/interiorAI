import { initialRooms } from '../data/rooms';

export function getRooms() {
return initialRooms;
}

export function getRoomById(roomId, rooms = initialRooms) {
return rooms.find(room => room.id === roomId);
}

export function createRoomState(room) {
return {
...room,
furniture: [...(room.furniture ?? [])],
};
}
