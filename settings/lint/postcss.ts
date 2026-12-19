interface PostcssConfig {
    plugins: {
        autoprefixer: Record<string, never>;
    };
}

const config: PostcssConfig = {
    plugins: {
        autoprefixer: {},
    },
};

export default config;
