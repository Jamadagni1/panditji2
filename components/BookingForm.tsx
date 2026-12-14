"use client";
import { FormEvent, useEffect, useState } from "react";
import { useLang } from "@/lib/lang";
import { WHATSAPP_NUMBER } from "@/lib/utils";
import { PUJA_CARDS, POOJA_VALUES, SANSKAAR_OPTIONS } from "./home/data";
import { useLocalized } from "./home/localize";

type Props = {
    pooja: string;
    onPoojaChange: (value: string) => void;
};

export default function BookingForm({ pooja, onPoojaChange }: Props) {
    const { t } = useLang();
    const L = useLocalized();
    const [address, setAddress] = useState("");
    const [locationStatus, setLocationStatus] = useState("");
    const [locating, setLocating] = useState(false);
    // Set after mount so the server render and client hydration match (no Date in render).
    const [minDate, setMinDate] = useState("");

    useEffect(() => {
        const now = new Date();
        const pad = (n: number) => String(n).padStart(2, "0");
        setMinDate(`${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`);
    }, []);

    /** Port of script.js getLocation(): reverse-geocodes the browser position into the address field. */
    const getLocation = () => {
        if (locating) return;
        if (!navigator.geolocation) {
            setLocationStatus("Geolocator aapke browser mein support nahi karta.");
            return;
        }

        setLocationStatus("Location dhund rahe hain...");
        setLocating(true);

        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const lat = position.coords.latitude;
                const lon = position.coords.longitude;

                try {
                    const response = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`
                    );
                    if (!response.ok) throw new Error(`reverse geocode ${response.status}`);
                    const data = await response.json();

                    if (data.display_name) {
                        setAddress(data.display_name);
                        setLocationStatus("Location mil gayi!");
                    } else {
                        setAddress(`Lat: ${lat}, Lon: ${lon}`);
                        setLocationStatus("Coordinates mil gaye hain.");
                    }
                } catch {
                    setLocationStatus("Address nikalne mein dikkat hui.");
                    setAddress(`Lat: ${lat}, Lon: ${lon}`);
                }

                setLocating(false);
            },
            (err) => {
                setLocationStatus(
                    err.code === err.PERMISSION_DENIED