import { col } from '../db';

export const schoolRepo = {
  findById(schoolId: string) {
    return col('schools').findOne({ school_id: schoolId });
  },

  findAll() {
    return col('schools').find({}).project({ _id: 0 }).toArray();
  },

  findAllSlim() {
    return col('schools').find({}).project({ school_id: 1 }).toArray();
  },

  async insertOne(doc: any) {
    await col('schools').insertOne(doc);
  },
};
