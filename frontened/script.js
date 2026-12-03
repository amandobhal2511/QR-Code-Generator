const isLocal =
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1";

const API_URL = isLocal
    ? "http://localhost:8000"
    : "https://qr-code-generator-backend-sepia.vercel.app";

const input = document.getElementById("qrInput");
const generateButton = document.getElementById("generateButton");
const qrContainer = document.getElementById("qrContainer");
const downloadButton = document.getElementById("downloadButton");
const errorMessage = document.getElementById("errorMessage");
const qrLoader = document.getElementById("qrLoader");
const buttonSpinner = document.getElementById("buttonSpinner");
const generateLabel = document.getElementById("generateLabel");

let qrCodeData;
let isGenerating = false;

// Manage the loading UI in one place.
function setLoading(loading) {
    isGenerating = loading;
    generateButton.disabled = loading;
    generateButton.setAttribute("aria-busy", String(loading));
    buttonSpinner.classList.toggle("hidden", !loading);
    generateLabel.textContent = loading ? "Generating..." : "Generate QR Code";
    qrLoader.classList.toggle("hidden", !loading);
    qrContainer.classList.toggle("hidden", loading);
    qrContainer.classList.toggle("flex", !loading);
    downloadButton.disabled = loading || !qrCodeData;
}

// GENERATE QR CODE
generateButton.addEventListener("click", async () => {
    if (isGenerating) return;

    const text = input.value;

    if (text.trim() === "") {
        errorMessage.textContent = "Please enter some text or URL";
        errorMessage.classList.remove("hidden");
        return;
    }

    errorMessage.classList.add("hidden");
    qrCodeData = undefined;
    qrContainer.innerHTML = "";
    setLoading(true);

    // Prevent an unresponsive server from leaving the UI loading indefinitely.
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    try {
        const response = await fetch(`${API_URL}/generateQR`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ content: text }),
            signal: controller.signal
        });

        const result = await response.json();

        if (!response.ok) {
            errorMessage.textContent = result.message || "Something went wrong";
            errorMessage.classList.remove("hidden");
            return;
        }

        if (typeof result.qrcode !== "string" || !result.qrcode) {
            throw new Error("Invalid QR code response");
        }

        const qrImage = document.createElement("img");
        qrImage.src = result.qrcode;
        qrImage.alt = "Generated QR Code";
        qrImage.className = "w-48 h-48 rounded-xl shadow-md";

        qrContainer.appendChild(qrImage);
        qrCodeData = result.qrcode;
    } catch (error) {
        console.error(error);
        errorMessage.textContent = error.name === "AbortError"
            ? "Request timed out. Please try again."
            : "Unable to generate the QR code. Please try again.";
        errorMessage.classList.remove("hidden");
    } finally {
        clearTimeout(timeout);
        setLoading(false);
    }
});

// DOWNLOAD QR CODE
downloadButton.addEventListener("click", () => {
    if (isGenerating || !qrCodeData) return;

    const link = document.createElement("a");
    link.href = qrCodeData;
    link.download = "qr-code.png";
    link.click();
});

// HIDE ERROR WHEN USER STARTS TYPING
input.addEventListener("input", () => {
    if (input.value.trim() !== "") {
        errorMessage.classList.add("hidden");
    }
});
