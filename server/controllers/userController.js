import { searchUsers } from "../services/userService.js";

export const searchUsersController = async (req, res, next) => {
  try {
    const query = req.query.q ?? req.query.search ?? "";
    const limit = req.query.limit;
    const users = await searchUsers({
      query,
      currentUserId: req.user.id,
      limit,
    });

    res.status(200).json({
      success: true,
      users,
    });
  } catch (error) {
    next(error);
  }
};
