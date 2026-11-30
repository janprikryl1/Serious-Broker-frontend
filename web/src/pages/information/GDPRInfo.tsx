import {FC} from "react";
import {TitleHeader} from "../../components/about/TitleHeader.tsx";
import {useTranslation} from "react-i18next";

export const GdprInfo:FC = () => {
    const {t} = useTranslation();

    return (
      <>
          <TitleHeader title={t("GDPR")} />
          <div className="container tw-py-8">
              <div className="tw-mx-auto tw-flex tw-flex-col tw-gap-6 tw-text-sm tw-text-stone-200 sm:tw-text-base lg:tw-text-lg">
                  <p className="tw-text-sm sm:tw-text-base lg:tw-text-lg">
                      {t("Based on EU Regulation 2016/679 (GDPR), we inform you that we process your personal data in connection with marketing activities and the sale of our goods.")}
                  </p>

                  <div>
                      <h5 className="tw-mb-3 tw-text-base tw-font-semibold tw-text-white sm:tw-text-lg lg:tw-text-xl">
                          {t("What data we process and why")}
                      </h5>
                      <ul className="tw-flex tw-list-disc tw-flex-col tw-gap-2 tw-pl-6">
                          <li className="tw-text-sm sm:tw-text-base lg:tw-text-lg">
                              <strong>{t("Contract fulfillment and invoicing:")} </strong>
                              {t("We process contact and identification data (obtained via email, post, phone, or in person) to prepare and fulfill orders, handle deliveries, issue invoices, and manage potential complaints.")}
                          </li>
                          <li className="tw-text-sm sm:tw-text-base lg:tw-text-lg">
                              <strong>{t("Legal obligation:")} </strong>
                              {t("Invoicing data must be kept on record for 10 years due to a legal obligation under the VAT Act.")}
                          </li>
                          <li className="tw-text-sm sm:tw-text-base lg:tw-text-lg">
                              <strong>{t("Legitimate interest (Marketing):")} </strong>
                              {t("We also use contact data to send email offers, invitations, printed, and other promotional materials. You can opt out of these communications at any time via the link at the bottom of each message.")}
                          </li>
                      </ul>
                  </div>

                  <div>
                      <h5 className="tw-mb-3 tw-text-base tw-font-semibold tw-text-white sm:tw-text-lg lg:tw-text-xl">
                          {t("AI assistant")}
                      </h5>
                      <p className="tw-mb-3 tw-text-sm sm:tw-text-base lg:tw-text-lg">
                          {t("The website has an AI assistant (chat in the bottom right corner) that answers questions about the website, the platform data and, for signed-in users, their own account.")}
                      </p>
                      <ul className="tw-flex tw-list-disc tw-flex-col tw-gap-2 tw-pl-6">
                          <li className="tw-text-sm sm:tw-text-base lg:tw-text-lg">
                              <strong>{t("What we store:")} </strong>
                              {t("the questions you write to the assistant, its answers and the address of the page where you asked. If you are signed in, the conversation is linked to your account. We do not store your IP address, only a one-way hash of it to limit the number of messages.")}
                          </li>
                          <li className="tw-text-sm sm:tw-text-base lg:tw-text-lg">
                              <strong>{t("Your account data:")} </strong>
                              {t("if you are signed in, the assistant can read the data of your own account (e.g. investment plans, portfolios, watchlist) to answer your question. It cannot access other users' data. At your request it can also add or remove items on your watchlist.")}
                          </li>
                          <li className="tw-text-sm sm:tw-text-base lg:tw-text-lg">
                              <strong>{t("Processing by Anthropic:")} </strong>
                              {t("to generate the answers, your question, the text of the page you are on and the account data needed for the answer are sent to Anthropic, PBC (USA), the provider of the Claude AI model, which processes them on our behalf. When you ask about news, the assistant also searches the web through Anthropic.")}
                          </li>
                          <li className="tw-text-sm sm:tw-text-base lg:tw-text-lg">
                              <strong>{t("Data retention:")} </strong>
                              {t("conversations are automatically deleted 90 days after the last message.")}
                          </li>
                          <li className="tw-text-sm sm:tw-text-base lg:tw-text-lg">
                              <strong>{t("Who can read the conversations:")} </strong>
                              {t("administrators of Serious Broker can read stored conversations in the administration to improve the assistant and resolve problems. Your name and e-mail are not shown there.")}
                          </li>
                          <li className="tw-text-sm sm:tw-text-base lg:tw-text-lg">
                              <strong>{t("Your choice:")} </strong>
                              {t("using the assistant is voluntary. Signed-in users can hide it in their profile settings. Please do not write sensitive personal data into the chat. You can request deletion of your conversations from the contact person below.")}
                          </li>
                      </ul>
                  </div>

                  <div>
                      <h5 className="tw-mb-2 tw-text-base tw-font-semibold tw-text-white sm:tw-text-lg lg:tw-text-xl">
                          {t("Your Rights")}
                      </h5>
                      <p className="tw-text-sm sm:tw-text-base lg:tw-text-lg">
                          {t("You have the right to request access to, correction, deletion, or restriction of processing of your personal data, object to processing, withdraw consent, and lodge a complaint with a supervisory authority.")}
                      </p>
                  </div>

                  <hr className="tw-text-stone-300" />

                  <div>
                      <p className="tw-text-sm sm:tw-text-base lg:tw-text-lg">
                          <strong>{t("Data Controller:")} </strong>
                          {t("Serious Investment s.r.o., with registered office at Stanislavského 355, 72100 Ostrava - Svinov")}
                      </p>
                      <p className="tw-text-sm sm:tw-text-base lg:tw-text-lg">
                          <strong>{t("Contact person for data protection:")} </strong>
                          Marie Fasugová ({t("Mobile")}: +420 603 242 708, fasugova@serious-investment.cz)
                      </p>
                  </div>
              </div>
          </div>
      </>
    );
}