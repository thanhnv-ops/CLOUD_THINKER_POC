const catchAsync = require("../../utils/catchAsync");
const { boxTransactionService } = require("../index.service");

// GET /
const queryBoxes = catchAsync(async (req, res) => {
    const result = await boxTransactionService.queryBoxes(req.query);
    res.status(200).json({
        message: "Lấy danh sách Box thành công",
        data: result,
    });
});

// GET /notes
const getBoxesWithNotes = catchAsync(async (req, res) => {
    const result = await boxTransactionService.getBoxesWithNotes();
    res.status(200).json({
        message: "Lấy danh sách Box có ghi chú thành công",
        data: result,
    });
});

const createDraftBox = catchAsync(async (req, res) => {
    const box = await boxTransactionService.createDraftBox(req.body, req.user);
    res.status(200).json({
        status: true,
        message: "Tạo box nhap",
        data: box,
    });
});

// GET /:id
const getBox = catchAsync(async (req, res) => {
    const { box, senderInfo } = await boxTransactionService.getBoxDetailById(
        req.params.id
    );
    res.status(200).json({
        message: "Lấy chi tiết Box thành công",
        data: box,
        sender: senderInfo,
    });
});

const getBoxDetailByMessengerId = catchAsync(async (req, res) => {
    const { box, senderInfo } =
        await boxTransactionService.getBoxDetailByMessengerId(req.params.id);
    res.status(200).json({
        message: "Lấy chi tiết Box thành công",
        data: box,
        sender: senderInfo,
    });
});

// GET /:id/sender-info
const getSenderInfo = catchAsync(async (req, res) => {
    const { box, senders } = await boxTransactionService.getSenderInfo(
        req.params.id
    );
    res.status(200).json({
        message: "Lấy thông tin người gửi thành công",
        box,
        senders,
    });
});

// PATCH /:id
const updateBox = catchAsync(async (req, res) => {
    const box = await boxTransactionService.updateBoxById(
        req.user,
        req.params.id,
        req.body,
        req
    );
    res.status(200).json({
        status: true,
        message: "Cập nhật Box thành công",
        box,
    });
});

// PATCH /messenger/:id
const updateBoxByMessengerId = catchAsync(async (req, res) => {
    const box = await boxTransactionService.updateBoxByMessengerId(
        req.user,
        req.params.id,
        req.body,
        req
    );
    res.status(200).json({
        status: true,
        message: "Cập nhật Box thành công",
        box,
    });
});

// PATCH /:id/lock
const switchLock = catchAsync(async (req, res) => {
    const box = await boxTransactionService.switchBoxLock(
        req.user,
        req.params.id,
        req
    );
    res.status(200).json({
        status: true,
        message: "Thay đổi trạng thái khóa Box thành công",
        data: box,
    });
});

// POST /:id/undo
const undoBox = catchAsync(async (req, res) => {
    const box = await boxTransactionService.undoBox(
        req.user,
        req.params.id,
        req
    );
    res.status(200).json({
        status: true,
        message: "Hoàn tác Box thành công",
        data: box,
    });
});

// POST /:id/notes
const addNote = catchAsync(async (req, res) => {
    const box = await boxTransactionService.addNoteToBox(
        req.user,
        req.params.id,
        req.body.note,
        req
    );
    res.status(200).json({
        status: true,
        message: "Thêm ghi chú thành công",
        data: box,
    });
});

// DELETE /:id/notes
const deleteNote = catchAsync(async (req, res) => {
    const box = await boxTransactionService.deleteNoteFromBox(
        req.user,
        req.params.id,
        req.body.note,
        req
    );
    res.status(200).json({
        status: true,
        message: "Xóa ghi chú thành công",
        data: box,
    });
});

// POST /:id/reget-mess-info
const regetMessInfo = catchAsync(async (req, res) => {
    const box = await boxTransactionService.refreshMessengerInfo(req.params.id);
    res.status(200).json({
        message: "Lấy lại thông tin box thành công",
        data: box,
    });
});

const regetMessInfoByMessengerId = catchAsync(async (req, res) => {
    const box = await boxTransactionService.refreshMessengerInfoByMessengerId(req.params.id);
    res.status(200).json({
        message: "Lấy lại thông tin box thành công",
        data: box,
    });
});

// POST /customers/:facebookId/reget-fb-info
const regetFBInfo = catchAsync(async (req, res) => {
    const customer = await boxTransactionService.refreshFacebookInfo(
        req.params.facebookId
    );
    res.status(200).json({
        message: "Lấy lại thông tin Facebook thành công",
        data: customer,
    });
});

module.exports = {
    queryBoxes,
    getBoxesWithNotes,
    getBox,
    getSenderInfo,
    updateBox,
    switchLock,
    undoBox,
    addNote,
    deleteNote,
    regetMessInfo,
    regetFBInfo,
    getBoxDetailByMessengerId,
    createDraftBox,
    updateBoxByMessengerId,
    regetMessInfoByMessengerId
};
