export function success(res, data, status = 200) {
    return res.status(status).json({ success: true, data });
}
export function paginated(res, data, page, pageSize, total) {
    return res.status(200).json({
        success: true,
        data,
        pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) }
    });
}
