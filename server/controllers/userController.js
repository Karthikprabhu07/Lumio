import {
  connectUserByCode,
  regenerateUserConnectCode,
  searchUsers,
  updateUserPublicKey,
} from "../services/userService.js";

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

export const connectByCodeController = async (req, res, next) => {
  try {
    const user = await connectUserByCode({
      code: req.body?.code,
      currentUserId: req.user.id,
    });

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
};

export const regenerateCodeController = async (req, res, next) => {
  try {
    const user = await regenerateUserConnectCode(req.user.id);

    res.status(200).json({
      success: true,
      connectCode: user.connectCode,
      user,
    });
  } catch (error) {
    next(error);
  }
};

export const updatePublicKeyController = async (req, res, next) => {
  try {
    const user = await updateUserPublicKey(req.user.id, req.body?.publicKey);

    res.status(200).json({
      success: true,
      publicKey: user.publicKey,
      user,
    });
  } catch (error) {
    next(error);
  }
};
