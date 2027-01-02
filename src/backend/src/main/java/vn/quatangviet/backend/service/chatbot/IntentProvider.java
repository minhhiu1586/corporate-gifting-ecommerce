package vn.quatangviet.backend.service.chatbot;

public interface IntentProvider {
    String classify(String question);

    default String advise(String context) {
        return null;
    }
}
