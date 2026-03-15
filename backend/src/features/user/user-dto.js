class UserDTO {

    static from(doc) {
        if (!doc) return null;
        const d = typeof doc.toObject === "function" ? doc.toObject() : doc;

        return {
            _id:       d._id,
            fullName:  d.fullName  ?? null,
            email:     d.email,
            status:    d.status,
            lastLogin: d.lastLogin ?? null,
            createdAt: d.createdAt,
            updatedAt: d.updatedAt,
        };
    }

    static fromMany(docs) {
        if (!Array.isArray(docs)) return [];
        return docs.map(UserDTO.from);
    }
}

export { UserDTO };