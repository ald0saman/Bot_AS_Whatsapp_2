function isValidDate(date) {
    const regex = /^\d{2}-\d{2}-\d{4}$/;
    if (!regex.test(date)) return false;

    const [day, month, year] = date.split("-").map(Number);

    const d = new Date(year, month - 1, day);

    return (
        d.getFullYear() === year &&
        d.getMonth() === month - 1 &&
        d.getDate() === day
    );
}

function isValidTime(time) {
    const regex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    return regex.test(time);
}

function formatDate(date = "01-01-2026") {
    const [day, month, year] = date.split("-");
    return day && month && year ? `${year}-${month}-${day}` : null;
};

function formatDateEx(date) {
    const tanggal = new Date(date).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });

    return tanggal;
};

function isValidTimeSF(start_time, finish_time) {
    const [startHour, startMinute] = start_time.split(":").map(Number);
    const [finishHour, finishMinute] = finish_time.split(":").map(Number);

    // Cek apakah start_time >= finish_time
    if (startHour > finishHour || (startHour === finishHour && startMinute >= finishMinute)) {
        return false; // Tidak valid
    }

    return true; // Valid
}

module.exports = {
    isValidDate,
    isValidTime,
    formatDate,
    formatDateEx,
    isValidTimeSF
};