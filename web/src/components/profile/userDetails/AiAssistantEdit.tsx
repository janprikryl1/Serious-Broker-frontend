import { Form } from "react-bootstrap";
import { ChangeEvent, FC } from "react";
import { useTranslation } from "react-i18next";
import { useUserDetails } from "../../../utils/providers/UserDetailsProvider.tsx";

/**
 * Zobrazovat AI asistenta (plovoucí chat vpravo dole). Uloží se s ostatními
 * údaji profilu tlačítkem dole (`user.ai_chat_hidden` na backendu), takže platí
 * na všech zařízeních, kde je uživatel přihlášený.
 */
export const AiAssistantEdit: FC = () => {
    const { t } = useTranslation();
    const { userDetails, setUserDetails } = useUserDetails();

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        const show = e.target.checked;
        setUserDetails((prevDetails) => ({ ...prevDetails!, ai_chat_hidden: !show }));
    };

    return (
        <Form className="padding-bottom tw-pb-4">
            <h3 className="tw-mb-4 tw-text-lg sm:tw-text-xl lg:tw-text-2xl">{t("AI assistant")}</h3>
            <Form.Check
                checked={!userDetails!.ai_chat_hidden}
                type="switch"
                id="ai-chat-visible"
                label={t("Show the AI assistant on the website")}
                name="ai_chat_visible"
                onChange={handleChange}
                className="tw-mb-1 tw-text-sm sm:tw-text-base"
            />
            <p className="tw-text-xs tw-opacity-75">
                {t("When turned off, the chat button in the bottom right corner is hidden on all your devices.")}
            </p>
        </Form>
    );
};
