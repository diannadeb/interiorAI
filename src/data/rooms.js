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
color: '#b9a58c',
},

walls: [
{
id: 'back-wall',
start: [-4, -3.5],
end: [4, -3.5],
height: 4,
thickness: 0.15,
color: '#eeeae2',
},
{
id: 'left-wall',
start: [-4, -3.5],
end: [-4, 3.5],
height: 4,
thickness: 0.15,
color: '#e5e0d7',
},
{
id: 'right-wall',
start: [4, -3.5],
end: [4, 3.5],
height: 4,
thickness: 0.15,
color: '#e5e0d7',
},
],

windows: [
{
wallId: 'back-wall',
width: 2.5,
height: 1.7,
centerHeight: 2.3,
color: '#a9c9d2',
},
],

doors: [
{
id: 'main-door',
wallId: 'right-wall',
width: 0.95,
height: 2.1,
centerOffset: 3.5,
},
],

ceilingHeight: 4,
},

finishes: {
floor: 'wood',
walls: 'warm-white',
},
},
];
