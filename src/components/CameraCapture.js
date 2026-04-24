import React, { useRef, useState, useEffect } from "react";

const CameraCapture = ({ setUploadedImage, setDiseaseResult }) => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  const [cameraOn, setCameraOn] = useState(false);

  // 🎥 START CAMERA
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
      });

      streamRef.current = stream;
      setCameraOn(true); // trigger render

    } catch (err) {
      console.error("Camera error:", err);

      if (err.name === "NotAllowedError") {
        alert("❌ Permission denied. Allow camera.");
      } else if (err.name === "NotReadableError") {
        alert("⚠️ Camera is already in use by another app.");
      } else {
        alert("⚠️ Camera error: " + err.message);
      }
    }
  };

  // 🔥 ATTACH STREAM AFTER VIDEO RENDER
  useEffect(() => {
    if (cameraOn && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
    }
  }, [cameraOn]);

  // ❌ STOP CAMERA
  const stopCamera = () => {
    const stream = streamRef.current;
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }
    setCameraOn(false);
  };

  // 📸 CAPTURE IMAGE
  const captureImage = async () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0);

    const imageData = canvas.toDataURL("image/png");

    setUploadedImage(imageData);
    setDiseaseResult(null);

    // convert base64 → file
    const blob = await (await fetch(imageData)).blob();
    const file = new File([blob], "camera.png", { type: "image/png" });

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("http://127.0.0.1:8000/predict-disease/", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      const cleanName = data.disease
        .replace(/___/g, " ")
        .replace(/_/g, " ");

      setDiseaseResult({
        name: cleanName,
        severity: data.severity || "Unknown",
        color:
          data.severity === "High"
            ? "#ef4444"
            : data.severity === "Medium"
            ? "#f59e0b"
            : "#10b981",
        treatment:
          data.treatment || "No treatment information available.",
      });

      stopCamera(); // auto close

    } catch (err) {
      console.error("API error:", err);
      alert("❌ Failed to process image");
    }
  };

  return (
    <div style={{ marginTop: 10 }}>
      {!cameraOn ? (
        <button onClick={startCamera}>📷 Open Camera</button>
      ) : (
        <div>
          <video
            ref={videoRef}
            autoPlay
            playsInline
            style={{ width: "100%", borderRadius: 10 }}
          />

          <div style={{ marginTop: 10 }}>
            <button onClick={captureImage}>📸 Capture</button>

            <button
              onClick={stopCamera}
              style={{ marginLeft: 10 }}
            >
              ❌ Close
            </button>
          </div>

          <canvas ref={canvasRef} style={{ display: "none" }} />
        </div>
      )}
    </div>
  );
};

export default CameraCapture;