function RoomModel() {
return (
<>
{/* Пол */}
<mesh
rotation={[-Math.PI / 2, 0, 0]}
position={[0, 0, 0]}
name="floor"
>
<planeGeometry args={[8, 7]} />
<meshStandardMaterial color="#b9a58c" />
</mesh>

{/* Задняя стена */}
<mesh position={[0, 2, -3.5]} name="back-wall">
<boxGeometry args={[8, 4, 0.15]} />
<meshStandardMaterial color="#eeeae2" />
</mesh>

{/* Левая стена */}
<mesh position={[-4, 2, 0]} name="left-wall">
<boxGeometry args={[0.15, 4, 7]} />
<meshStandardMaterial color="#e5e0d7" />
</mesh>

{/* Правая стена */}
<mesh position={[4, 2, 0]} name="right-wall">
<boxGeometry args={[0.15, 4, 7]} />
<meshStandardMaterial color="#e5e0d7" />
</mesh>

{/* Окно */}
<mesh position={[0, 2.3, -3.4]} name="window">
<boxGeometry args={[2.5, 1.7, 0.04]} />
<meshStandardMaterial
color="#a9c9d2"
emissive="#456879"
emissiveIntensity={0.2}
/>
</mesh>

{/* Рама окна */}
<mesh position={[0, 3.18, -3.36]}>
<boxGeometry args={[2.7, 0.08, 0.08]} />
<meshStandardMaterial color="#ffffff" />
</mesh>

<mesh position={[0, 1.42, -3.36]}>
<boxGeometry args={[2.7, 0.08, 0.08]} />
<meshStandardMaterial color="#ffffff" />
</mesh>

{[-1.3, 1.3].map((x) => (
<mesh key={x} position={[x, 2.3, -3.36]}>
<boxGeometry args={[0.08, 1.8, 0.08]} />
<meshStandardMaterial color="#ffffff" />
</mesh>
))}
</>
);
}

export default RoomModel;
