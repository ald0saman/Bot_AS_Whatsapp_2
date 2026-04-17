module.exports = function getMessageBody(msg) {
    return (
        msg.message?.conversation ||
        msg.message?.extendedTextMessage?.text ||
        msg.message?.buttonsResponseMessage?.selectedButtonId ||
        msg.message?.listResponseMessage?.singleSelectReply?.selectedRowId ||
        msg.message?.interactiveResponseMessage?.body?.text ||
        msg.message?.templateButtonReplyMessage?.selectedId ||
        ""
    );
};