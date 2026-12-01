const roomModel = require('../models/roomModel');
const { validateRoom, parseRoomId } = require('../validators/roomValidator');
const { AppError, mapRoomError } = require('../errors');

async function listRooms(req, res) {
  res.json(await roomModel.listRooms());
}

async function getRoom(req, res) {
  const room = await roomModel.findRoomById(parseRoomId(req.params.id));
  if (!room) throw new AppError(404, 'Sala não encontrada.');
  res.json(room);
}

async function createRoom(req, res) {
  try {
    const room = await roomModel.createRoom(validateRoom(req.body));
    res.status(201).json(room);
  } catch (error) {
    mapRoomError(error);
  }
}

async function updateRoom(req, res) {
  try {
    const room = await roomModel.updateRoom(parseRoomId(req.params.id), validateRoom(req.body));
    res.json(room);
  } catch (error) {
    mapRoomError(error);
  }
}

async function deleteRoom(req, res) {
  try {
    await roomModel.deleteRoom(parseRoomId(req.params.id));
    res.status(204).end();
  } catch (error) {
    mapRoomError(error);
  }
}

module.exports = { listRooms, getRoom, createRoom, updateRoom, deleteRoom };
