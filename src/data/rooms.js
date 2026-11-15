export const initialRooms = [
{
id: 'room-1',
name: 'Моя первая комната',
model: 'basic-room',
furniture: [],

geometry: {
floor: {
outline: [
[-4, -3.5],
[4, -3.5],
[4, 3.5],
[-4, 3.5],
],
},

walls: [
{
id: 'back-wall',
start: [-4, -3.5],
end: [4, -3.5],
height: 4,
thickness: 0.15,
},
{
id: 'left-wall',
start: [-4, -3.5],
end: [-4, 3.5],
height: 4,
thickness: 0.15,
},
{
id: 'right-wall',
start: [4, -3.5],
end: [4, 3.5],
height: 4,
thickness: 0.15,
},
],

ceilingHeight: 4,
},
},
];
