export const homePath = (user) => (user.role === 'manager' ? '/manager' : '/student');
